"""
Exploratory Data Analysis (EDA) Pipeline
Computes: summary stats, value counts, correlation matrix, column metadata.
"""
import pandas as pd
import numpy as np
from scipy import stats as scipy_stats


def compute_eda(df: pd.DataFrame) -> dict:
    result = {
        "shape": {"rows": len(df), "cols": len(df.columns)},
        "column_types": {},
        "numeric_summary": {},
        "categorical_summary": {},
        "datetime_summary": {},
        "top_correlations": [],
        "missing_per_column": {},
    }

    # ── Column types ───────────────────────────────────────────────────────
    for col in df.columns:
        dtype = str(df[col].dtype)
        result["column_types"][col] = dtype

    # ── Missing per column ─────────────────────────────────────────────────
    missing = df.isnull().sum()
    result["missing_per_column"] = {
        col: int(v) for col, v in missing.items() if v > 0
    }

    # ── Numeric summary ────────────────────────────────────────────────────
    numeric_cols = df.select_dtypes(include=np.number).columns.tolist()
    for col in numeric_cols:
        s = df[col].dropna()
        if len(s) == 0:
            continue
        skewness = float(scipy_stats.skew(s))
        kurt     = float(scipy_stats.kurtosis(s))
        result["numeric_summary"][col] = {
            "count":  int(s.count()),
            "mean":   round(float(s.mean()), 4),
            "median": round(float(s.median()), 4),
            "std":    round(float(s.std()), 4),
            "min":    round(float(s.min()), 4),
            "max":    round(float(s.max()), 4),
            "q25":    round(float(s.quantile(0.25)), 4),
            "q75":    round(float(s.quantile(0.75)), 4),
            "skewness": round(skewness, 4),
            "kurtosis": round(kurt, 4),
            "zeros":  int((s == 0).sum()),
            "negatives": int((s < 0).sum()),
        }

    # ── Categorical summary ────────────────────────────────────────────────
    cat_cols = df.select_dtypes(include="object").columns.tolist()
    for col in cat_cols:
        s = df[col].dropna()
        vc = s.value_counts()
        result["categorical_summary"][col] = {
            "unique_count": int(s.nunique()),
            "top_values":   {str(k): int(v) for k, v in vc.head(10).items()},
            "null_count":   int(df[col].isnull().sum()),
        }

    # ── Datetime summary ───────────────────────────────────────────────────
    dt_cols = df.select_dtypes(include="datetime").columns.tolist()
    for col in dt_cols:
        s = df[col].dropna()
        result["datetime_summary"][col] = {
            "min":   str(s.min()),
            "max":   str(s.max()),
            "range_days": int((s.max() - s.min()).days) if len(s) > 0 else 0,
        }

    # ── Correlation matrix (top pairs) ────────────────────────────────────
    if len(numeric_cols) >= 2:
        corr_matrix = df[numeric_cols].corr()
        pairs = []
        for i, c1 in enumerate(numeric_cols):
            for c2 in numeric_cols[i+1:]:
                val = corr_matrix.loc[c1, c2]
                if not np.isnan(val):
                    pairs.append({
                        "col1": c1,
                        "col2": c2,
                        "correlation": round(float(val), 4),
                        "strength": _corr_label(val),
                    })
        pairs.sort(key=lambda x: abs(x["correlation"]), reverse=True)
        result["top_correlations"] = pairs[:10]
        result["correlation_matrix"] = {
            c: {c2: round(float(corr_matrix.loc[c, c2]), 4) for c2 in numeric_cols}
            for c in numeric_cols
        }

    return result


def _corr_label(val: float) -> str:
    a = abs(val)
    if a >= 0.8: return "very strong"
    if a >= 0.6: return "strong"
    if a >= 0.4: return "moderate"
    if a >= 0.2: return "weak"
    return "negligible"