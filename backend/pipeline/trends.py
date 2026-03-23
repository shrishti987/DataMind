"""
Trend Analysis Pipeline
Detects: time-based trends, moving averages, growth rates, monotonic trends.
"""
import pandas as pd
import numpy as np
from scipy import stats as scipy_stats


def compute_trends(df: pd.DataFrame) -> dict:
    result = {"trends": [], "has_time_series": False, "time_column": None}

    # ── Look for datetime column ───────────────────────────────────────────
    dt_cols = df.select_dtypes(include="datetime").columns.tolist()
    numeric_cols = df.select_dtypes(include=np.number).columns.tolist()

    if dt_cols:
        time_col = dt_cols[0]
        result["has_time_series"] = True
        result["time_column"] = time_col
        df_sorted = df.sort_values(time_col)

        for col in numeric_cols:
            s = df_sorted[col].dropna()
            if len(s) < 3:
                continue

            # Linear regression to find trend direction
            x = np.arange(len(s))
            slope, intercept, r, p, se = scipy_stats.linregress(x, s.values)

            # Moving average (window = 20% of data, min 3)
            window = max(3, len(s) // 5)
            ma = s.rolling(window=window, min_periods=1).mean()

            # Growth rate (first to last)
            start_val = s.iloc[0]
            end_val   = s.iloc[-1]
            growth_pct = ((end_val - start_val) / abs(start_val) * 100
                          if start_val != 0 else 0)

            result["trends"].append({
                "column":     col,
                "direction":  "upward" if slope > 0 else "downward",
                "slope":      round(float(slope), 6),
                "r_squared":  round(float(r**2), 4),
                "p_value":    round(float(p), 4),
                "significant": p < 0.05,
                "growth_pct": round(float(growth_pct), 2),
                "moving_avg_window": window,
                "start_value": round(float(start_val), 4),
                "end_value":   round(float(end_val), 4),
            })

    else:
        # No datetime — check for monotonic numeric trends
        for col in numeric_cols:
            s = df[col].dropna()
            if len(s) < 5:
                continue
            x = np.arange(len(s))
            slope, _, r, p, _ = scipy_stats.linregress(x, s.values)
            if abs(r**2) > 0.3:  # Only report meaningful trends
                result["trends"].append({
                    "column":    col,
                    "direction": "upward" if slope > 0 else "downward",
                    "slope":     round(float(slope), 6),
                    "r_squared": round(float(r**2), 4),
                    "p_value":   round(float(p), 4),
                    "significant": p < 0.05,
                    "note": "No datetime column — trend computed over row order",
                })

    return result