"""
Outlier Detection Pipeline
Uses both IQR (robust) and Z-score methods.
Returns per-column outlier info with plain-English explanations.
"""
import pandas as pd
import numpy as np
from scipy import stats as scipy_stats


def detect_outliers(df: pd.DataFrame) -> dict:
    result = {"outliers": [], "total_outlier_cells": 0}
    numeric_cols = df.select_dtypes(include=np.number).columns.tolist()

    for col in numeric_cols:
        s = df[col].dropna()
        if len(s) < 4:
            continue

        # IQR method
        Q1  = s.quantile(0.25)
        Q3  = s.quantile(0.75)
        IQR = Q3 - Q1
        lower_iqr = Q1 - 1.5 * IQR
        upper_iqr = Q3 + 1.5 * IQR
        iqr_outliers = s[(s < lower_iqr) | (s > upper_iqr)]

        # Z-score method
        z_scores = np.abs(scipy_stats.zscore(s))
        z_outliers = s[z_scores > 3]

        # Union of both methods
        all_outlier_idx = iqr_outliers.index.union(z_outliers.index)
        count = len(all_outlier_idx)

        if count == 0:
            continue

        pct = round(count / len(s) * 100, 2)

        # Get the actual outlier values (top 5)
        outlier_vals = s.loc[all_outlier_idx].sort_values()
        sample_vals  = outlier_vals.head(3).tolist() + outlier_vals.tail(3).tolist()
        sample_vals  = list(set(round(float(v), 4) for v in sample_vals))

        result["outliers"].append({
            "column":       col,
            "count":        count,
            "percentage":   pct,
            "iqr_count":    len(iqr_outliers),
            "zscore_count": len(z_outliers),
            "lower_bound":  round(float(lower_iqr), 4),
            "upper_bound":  round(float(upper_iqr), 4),
            "sample_values": sample_vals[:6],
            "severity":     _severity(pct),
            "explanation":  _explain(col, count, pct, lower_iqr, upper_iqr),
        })

        result["total_outlier_cells"] += count

    return result


def _severity(pct: float) -> str:
    if pct >= 10: return "high"
    if pct >= 5:  return "medium"
    return "low"


def _explain(col, count, pct, lower, upper) -> str:
    return (
        f"Column '{col}' has {count} outliers ({pct}% of values). "
        f"Expected range: [{round(lower, 2)}, {round(upper, 2)}]. "
        f"These values may indicate data entry errors, genuine anomalies, "
        f"or exceptional business events worth investigating."
    )