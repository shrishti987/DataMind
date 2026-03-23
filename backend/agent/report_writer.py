"""
Report Writer
Handles all LLM-based narrative generation for the DataMind report.
Called by orchestrator.py — writes executive summary, insights, recommendations.
"""
import os
import json
from dotenv import load_dotenv

load_dotenv()

PROVIDER = os.getenv("LLM_PROVIDER", "anthropic").lower()
MODEL    = os.getenv("LLM_MODEL", "claude-3-5-sonnet-20241022")


async def write_executive_summary(analysis_bundle: dict) -> str:
    """
    Write a 3-4 sentence executive summary of the dataset.
    Plain English, non-technical, suitable for business stakeholders.
    """
    prompt = f"""You are a senior data analyst. Write a concise 3-4 sentence executive summary 
for a dataset named "{analysis_bundle.get('filename', 'dataset')}".

Dataset stats:
- Shape: {analysis_bundle.get('eda', {}).get('shape', {})}
- Numeric columns: {list(analysis_bundle.get('eda', {}).get('numeric_summary', {}).keys())}
- Categorical columns: {list(analysis_bundle.get('eda', {}).get('categorical_summary', {}).keys())}
- Missing values fixed: {analysis_bundle.get('clean_info', {}).get('missing_fixed', 0)}
- Outliers found: {len(analysis_bundle.get('outliers', {}).get('outliers', []))} columns
- Trends found: {len(analysis_bundle.get('trends', {}).get('trends', []))}

Write ONLY the summary paragraph. No headings, no bullet points, no JSON. Just plain text."""

    return await _call_llm(prompt)


async def write_insights(analysis_bundle: dict) -> list[dict]:
    """
    Generate top 5 business insights from the analysis.
    Returns a list of {title, description} dicts.
    """
    eda      = analysis_bundle.get("eda", {})
    trends   = analysis_bundle.get("trends", {}).get("trends", [])
    outliers = analysis_bundle.get("outliers", {}).get("outliers", [])
    corr     = eda.get("top_correlations", [])

    prompt = f"""You are a senior data analyst. Based on this analysis, generate exactly 5 key business insights.

TOP CORRELATIONS: {json.dumps(corr[:5], default=str)}
TRENDS: {json.dumps(trends[:5], default=str)}
OUTLIERS: {json.dumps(outliers[:5], default=str)}
NUMERIC SUMMARY (partial): {json.dumps(dict(list(eda.get('numeric_summary', {}).items())[:4]), default=str)}

Respond ONLY with a JSON array (no markdown, no extra text):
[
  {{"title": "Short insight title", "description": "2-3 sentence business explanation"}},
  {{"title": "...", "description": "..."}},
  {{"title": "...", "description": "..."}},
  {{"title": "...", "description": "..."}},
  {{"title": "...", "description": "..."}}
]"""

    raw = await _call_llm(prompt)
    try:
        clean = raw.strip().lstrip("```json").lstrip("```").rstrip("```").strip()
        return json.loads(clean)
    except Exception:
        return [{"title": "Analysis Complete", "description": raw[:300]}]


async def write_recommendations(analysis_bundle: dict) -> list[str]:
    """
    Generate 3 actionable recommendations based on the findings.
    Returns a list of strings.
    """
    trends   = analysis_bundle.get("trends", {}).get("trends", [])
    outliers = analysis_bundle.get("outliers", {}).get("outliers", [])

    prompt = f"""Based on this data analysis, write exactly 3 short, actionable business recommendations.

TRENDS FOUND: {json.dumps(trends, default=str)}
OUTLIERS FOUND: {json.dumps(outliers, default=str)}

Respond ONLY with a JSON array of 3 strings (no markdown, no extra text):
["Recommendation 1", "Recommendation 2", "Recommendation 3"]"""

    raw = await _call_llm(prompt)
    try:
        clean = raw.strip().lstrip("```json").lstrip("```").rstrip("```").strip()
        return json.loads(clean)
    except Exception:
        return ["Review outlier columns for data quality issues.",
                "Investigate significant trend columns further.",
                "Consider deeper analysis on highly correlated variable pairs."]


async def write_data_quality_note(clean_info: dict) -> str:
    """
    Write a single sentence about data quality based on cleaning results.
    """
    missing   = clean_info.get("missing_fixed", 0)
    dupes     = clean_info.get("duplicates_removed", 0)
    dropped   = clean_info.get("columns_dropped", [])
    converted = clean_info.get("type_conversions", [])

    prompt = f"""Write ONE sentence summarizing data quality based on these cleaning results:
- Missing values fixed: {missing}
- Duplicate rows removed: {dupes}
- Columns dropped: {dropped}
- Type conversions: {converted}

Just one plain sentence. No JSON, no headings."""

    return await _call_llm(prompt)


async def write_chart_descriptions(chart_types: list[str], eda: dict, trends: dict) -> dict:
    """
    Write a short description for each chart type generated.
    Returns dict like {"distribution": "...", "correlation": "..."}
    """
    numeric_cols = list(eda.get("numeric_summary", {}).keys())
    trend_list   = trends.get("trends", [])

    prompt = f"""Write a short 1-2 sentence description for each of these chart types 
generated from a dataset with numeric columns: {numeric_cols}.
Trend columns: {[t['column'] for t in trend_list]}.

Chart types to describe: {chart_types}

Respond ONLY with a JSON object (no markdown):
{{
  "distribution": "...",
  "correlation": "...",
  "outliers": "...",
  "trends": "...",
  "scatter": "..."
}}

Only include keys for charts in the list: {chart_types}"""

    raw = await _call_llm(prompt)
    try:
        clean = raw.strip().lstrip("```json").lstrip("```").rstrip("```").strip()
        return json.loads(clean)
    except Exception:
        return {ct: f"{ct.title()} chart generated from the dataset." for ct in chart_types}


# ── LLM caller (supports Anthropic + OpenAI) ─────────────────────────────────

async def _call_llm(prompt: str) -> str:
    """Route to the configured LLM provider."""
    if PROVIDER == "anthropic":
        return await _call_anthropic(prompt)
    return await _call_openai(prompt)


async def _call_anthropic(prompt: str) -> str:
    import anthropic
    client = anthropic.AsyncAnthropic(api_key=os.getenv("ANTHROPIC_API_KEY"))
    msg = await client.messages.create(
        model=MODEL,
        max_tokens=1024,
        messages=[{"role": "user", "content": prompt}]
    )
    return msg.content[0].text


async def _call_openai(prompt: str) -> str:
    from openai import AsyncOpenAI
    client = AsyncOpenAI(api_key=os.getenv("OPENAI_API_KEY"))
    res = await client.chat.completions.create(
        model=os.getenv("LLM_MODEL", "gpt-4o"),
        messages=[{"role": "user", "content": prompt}],
        max_tokens=1024,
    )
    return res.choices[0].message.content