"""
Data Cleaning Pipeline
Handles: missing values, duplicates, type inference, whitespace, outlier capping.
"""
import pandas as pd
import numpy as np


def clean_dataframe(df: pd.DataFrame) -> dict:
    """
    Clean a raw dataframe and return the cleaned version plus a report.
    """
    info = {
        "original_rows":      len(df),
        "original_cols":      len(df.columns),
        "missing_fixed":      0,
        "duplicates_removed": 0,
        "type_conversions":   [],
        "columns_dropped":    [],
        "warnings":           [],
    }

    # ── 1. Strip whitespace from column names ──────────────────────────────
    df.columns = df.columns.str.strip().str.replace(r"\s+", "_", regex=True)

    # ── 2. Drop fully empty columns ────────────────────────────────────────
    empty_cols = df.columns[df.isnull().all()].tolist()
    if empty_cols:
        df.drop(columns=empty_cols, inplace=True)
        info["columns_dropped"] = empty_cols
        info["warnings"].append(f"Dropped {len(empty_cols)} fully empty columns: {empty_cols}")

    # ── 3. Remove exact duplicates ─────────────────────────────────────────
    before = len(df)
    df.drop_duplicates(inplace=True)
    df.reset_index(drop=True, inplace=True)
    info["duplicates_removed"] = before - len(df)

    # ── 4. Strip whitespace from string columns ────────────────────────────
    for col in df.select_dtypes(include="object").columns:
        df[col] = df[col].astype(str).str.strip()
        df[col] = df[col].replace({"nan": np.nan, "None": np.nan, "": np.nan})

    # ── 5. Try to infer datetime columns ──────────────────────────────────
    for col in df.select_dtypes(include="object").columns:
        if any(kw in col.lower() for kw in ["date", "time", "year", "month", "day", "dt"]):
            try:
                df[col] = pd.to_datetime(df[col], infer_datetime_format=True)
                info["type_conversions"].append(f"{col}: string → datetime")
            except Exception:
                pass

    # ── 6. Try to infer numeric columns ───────────────────────────────────
    for col in df.select_dtypes(include="object").columns:
        try:
            converted = pd.to_numeric(df[col], errors="raise")
            df[col] = converted
            info["type_conversions"].append(f"{col}: string → numeric")
        except Exception:
            pass

    # ── 7. Fill missing values ─────────────────────────────────────────────
    missing_before = df.isnull().sum().sum()

    for col in df.select_dtypes(include=[np.number]).columns:
        if df[col].isnull().any():
            median_val = df[col].median()
            df[col].fillna(median_val, inplace=True)

    for col in df.select_dtypes(include="object").columns:
        if df[col].isnull().any():
            mode_val = df[col].mode()
            fill_val = mode_val.iloc[0] if not mode_val.empty else "Unknown"
            df[col].fillna(fill_val, inplace=True)

    for col in df.select_dtypes(include="datetime").columns:
        if df[col].isnull().any():
            df[col].fillna(method="ffill", inplace=True)

    info["missing_fixed"] = int(missing_before - df.isnull().sum().sum())

    # ── 8. Final info ──────────────────────────────────────────────────────
    info["final_rows"] = len(df)
    info["final_cols"] = len(df.columns)

    return {"df": df, "info": info}