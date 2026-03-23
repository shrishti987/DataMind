"""
Agent Tools
LangChain-style tool definitions that the LLM orchestrator can call.
Each tool wraps a pipeline function and returns a structured result.
"""

from pipeline.cleaner  import clean_dataframe
from pipeline.eda      import compute_eda
from pipeline.trends   import compute_trends
from pipeline.outliers import detect_outliers
from pipeline.charts   import generate_charts
import pandas as pd
from pathlib import Path


# ── Tool 1: Data Cleaning ─────────────────────────────────────────────────────
def tool_clean_data(df: pd.DataFrame) -> dict:
    """
    Tool: clean_data
    Description: Cleans the dataframe — fixes missing values, removes duplicates,
    infers types, strips whitespace. Returns cleaned df + cleaning report.
    """
    result = clean_dataframe(df)
    return {
        "tool": "clean_data",
        "status": "success",
        "cleaned_df": result["df"],
        "report": result["info"],
        "summary": (
            f"Cleaned dataset: fixed {result['info']['missing_fixed']} missing values, "
            f"removed {result['info']['duplicates_removed']} duplicates, "
            f"performed {len(result['info']['type_conversions'])} type conversions."
        )
    }


# ── Tool 2: EDA ───────────────────────────────────────────────────────────────
def tool_run_eda(df: pd.DataFrame) -> dict:
    """
    Tool: run_eda
    Description: Runs full exploratory data analysis — summary statistics,
    correlation matrix, value counts for categorical columns, datetime info.
    """
    result = compute_eda(df)
    numeric_cols = list(result.get("numeric_summary", {}).keys())
    cat_cols     = list(result.get("categorical_summary", {}).keys())
    top_corr     = result.get("top_correlations", [])

    summary = f"EDA complete on {result['shape']['rows']} rows × {result['shape']['cols']} cols. "
    summary += f"Numeric: {numeric_cols}. Categorical: {cat_cols}. "
    if top_corr:
        t = top_corr[0]
        summary += f"Strongest correlation: {t['col1']} ↔ {t['col2']} = {t['correlation']} ({t['strength']})."

    return {
        "tool":    "run_eda",
        "status":  "success",
        "result":  result,
        "summary": summary,
    }


# ── Tool 3: Trend Analysis ────────────────────────────────────────────────────
def tool_analyze_trends(df: pd.DataFrame) -> dict:
    """
    Tool: analyze_trends
    Description: Detects trends across numeric columns. If a datetime column
    exists, computes time-based trends, growth rates, and moving averages.
    Otherwise checks for monotonic trends across row order.
    """
    result  = compute_trends(df)
    trends  = result.get("trends", [])
    has_ts  = result.get("has_time_series", False)

    if not trends:
        summary = "No significant trends detected in this dataset."
    else:
        up   = [t["column"] for t in trends if t["direction"] == "upward"]
        down = [t["column"] for t in trends if t["direction"] == "downward"]
        sig  = [t["column"] for t in trends if t.get("significant")]
        summary = (
            f"Found {len(trends)} trend(s). "
            f"Upward: {up or 'none'}. Downward: {down or 'none'}. "
            f"Statistically significant: {sig or 'none'}. "
            f"Time series detected: {has_ts}."
        )

    return {
        "tool":    "analyze_trends",
        "status":  "success",
        "result":  result,
        "summary": summary,
    }


# ── Tool 4: Outlier Detection ─────────────────────────────────────────────────
def tool_detect_outliers(df: pd.DataFrame) -> dict:
    """
    Tool: detect_outliers
    Description: Detects outliers in all numeric columns using both IQR
    (interquartile range) and Z-score methods. Returns per-column report
    with severity rating and plain-English explanation.
    """
    result   = detect_outliers(df)
    outliers = result.get("outliers", [])
    total    = result.get("total_outlier_cells", 0)

    if not outliers:
        summary = "No significant outliers detected. Data looks clean."
    else:
        high   = [o["column"] for o in outliers if o["severity"] == "high"]
        medium = [o["column"] for o in outliers if o["severity"] == "medium"]
        summary = (
            f"Found outliers in {len(outliers)} column(s). Total outlier cells: {total}. "
            f"High severity: {high or 'none'}. Medium severity: {medium or 'none'}."
        )

    return {
        "tool":    "detect_outliers",
        "status":  "success",
        "result":  result,
        "summary": summary,
    }


# ── Tool 5: Chart Generation ──────────────────────────────────────────────────
def tool_generate_charts(
    df: pd.DataFrame,
    eda_result: dict,
    trend_result: dict,
    output_dir: Path,
) -> dict:
    """
    Tool: generate_charts
    Description: Automatically decides which charts to generate based on
    the data shape and EDA results. Saves PNG files to output_dir.
    Returns list of saved chart paths.
    """
    chart_paths = generate_charts(df, eda_result, trend_result, output_dir)

    return {
        "tool":        "generate_charts",
        "status":      "success",
        "chart_paths": chart_paths,
        "summary":     f"Generated {len(chart_paths)} chart(s): {[Path(p).name for p in chart_paths]}",
    }


# ── Tool Registry (for orchestrator reference) ────────────────────────────────
TOOL_REGISTRY = {
    "clean_data":       tool_clean_data,
    "run_eda":          tool_run_eda,
    "analyze_trends":   tool_analyze_trends,
    "detect_outliers":  tool_detect_outliers,
    "generate_charts":  tool_generate_charts,
}


def get_tool_descriptions() -> str:
    """Returns a string description of all available tools for the LLM prompt."""
    return """
Available tools:
1. clean_data        — Fix missing values, duplicates, type mismatches
2. run_eda           — Summary statistics, correlations, value counts
3. analyze_trends    — Trend direction, growth rate, time series analysis
4. detect_outliers   — IQR + Z-score outlier detection with severity ratings
5. generate_charts   — Auto-generate relevant charts (distributions, heatmap, scatter, etc.)
"""