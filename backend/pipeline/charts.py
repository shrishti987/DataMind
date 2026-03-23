"""
Auto Chart Generation
The AI agent decides which charts to generate based on the data shape.
Outputs PNG files to the given directory.
"""
import pandas as pd
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import matplotlib.ticker as mticker
import seaborn as sns
from pathlib import Path

# ── Style ──────────────────────────────────────────────────────────────────
PALETTE    = ["#1a1aff", "#6c63ff", "#00c48c", "#f5a623", "#ff4757", "#2b2b38"]
BG_COLOR   = "#f7f6f2"
TEXT_COLOR = "#0a0a0f"
GRID_COLOR = "#e0dfd9"

plt.rcParams.update({
    "figure.facecolor":  BG_COLOR,
    "axes.facecolor":    "#ffffff",
    "axes.edgecolor":    GRID_COLOR,
    "axes.labelcolor":   TEXT_COLOR,
    "text.color":        TEXT_COLOR,
    "xtick.color":       TEXT_COLOR,
    "ytick.color":       TEXT_COLOR,
    "grid.color":        GRID_COLOR,
    "grid.linestyle":    "--",
    "grid.alpha":        0.6,
    "font.family":       "DejaVu Sans",
    "font.size":         11,
})


def generate_charts(
    df: pd.DataFrame,
    eda: dict,
    trends: dict,
    output_dir: Path,
) -> list[str]:
    """
    Generate all relevant charts and return list of saved PNG paths.
    The function auto-decides what charts make sense for the data.
    """
    output_dir = Path(output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)
    chart_paths = []

    numeric_cols = df.select_dtypes(include=np.number).columns.tolist()
    cat_cols     = df.select_dtypes(include="object").columns.tolist()
    dt_cols      = df.select_dtypes(include="datetime").columns.tolist()

    # 1. Distribution histograms (up to 6 numeric cols)
    if numeric_cols:
        path = _plot_distributions(df, numeric_cols[:6], output_dir)
        if path: chart_paths.append(path)

    # 2. Correlation heatmap (if 3+ numeric cols)
    if len(numeric_cols) >= 3:
        path = _plot_correlation_heatmap(df, numeric_cols, output_dir)
        if path: chart_paths.append(path)

    # 3. Box plots for outlier visualization (up to 6 cols)
    if numeric_cols:
        path = _plot_boxplots(df, numeric_cols[:6], output_dir)
        if path: chart_paths.append(path)

    # 4. Top categorical bar charts (up to 3 cat cols)
    for col in cat_cols[:3]:
        path = _plot_bar_chart(df, col, output_dir)
        if path: chart_paths.append(path)

    # 5. Time series (if datetime col exists)
    if dt_cols and numeric_cols:
        path = _plot_time_series(df, dt_cols[0], numeric_cols[:3], output_dir)
        if path: chart_paths.append(path)

    # 6. Scatter plot (top correlated pair)
    corr_pairs = eda.get("top_correlations", [])
    if corr_pairs and len(numeric_cols) >= 2:
        pair = corr_pairs[0]
        path = _plot_scatter(df, pair["col1"], pair["col2"], output_dir)
        if path: chart_paths.append(path)

    # 7. Pairplot (if 3-5 numeric cols)
    if 3 <= len(numeric_cols) <= 5:
        path = _plot_pairplot(df, numeric_cols, output_dir)
        if path: chart_paths.append(path)

    return chart_paths


# ── Individual chart functions ─────────────────────────────────────────────

def _plot_distributions(df, cols, out_dir):
    try:
        n   = len(cols)
        fig, axes = plt.subplots(1, n, figsize=(5 * n, 4))
        if n == 1: axes = [axes]
        for ax, col in zip(axes, cols):
            data = df[col].dropna()
            ax.hist(data, bins=30, color=PALETTE[0], edgecolor="white", linewidth=0.5, alpha=0.85)
            ax.set_title(col, fontsize=12, fontweight="bold", pad=8)
            ax.set_xlabel("Value")
            ax.set_ylabel("Frequency")
            ax.yaxis.set_major_formatter(mticker.FuncFormatter(lambda x, _: f"{int(x):,}"))
            ax.grid(axis="y")
        fig.suptitle("Value Distributions", fontsize=14, fontweight="bold", y=1.02)
        plt.tight_layout()
        path = str(out_dir / "chart_distributions.png")
        plt.savefig(path, dpi=150, bbox_inches="tight", facecolor=BG_COLOR)
        plt.close()
        return path
    except Exception as e:
        plt.close("all")
        print(f"[charts] distribution error: {e}")
        return None


def _plot_correlation_heatmap(df, cols, out_dir):
    try:
        corr = df[cols].corr()
        fig, ax = plt.subplots(figsize=(max(6, len(cols)), max(5, len(cols) - 1)))
        mask = np.triu(np.ones_like(corr, dtype=bool))
        sns.heatmap(
            corr, mask=mask, ax=ax,
            annot=True, fmt=".2f", annot_kws={"size": 10},
            cmap=sns.diverging_palette(220, 10, as_cmap=True),
            vmin=-1, vmax=1,
            linewidths=0.5, linecolor=GRID_COLOR,
            cbar_kws={"shrink": 0.8}
        )
        ax.set_title("Correlation Matrix", fontsize=14, fontweight="bold", pad=12)
        plt.tight_layout()
        path = str(out_dir / "chart_correlation.png")
        plt.savefig(path, dpi=150, bbox_inches="tight", facecolor=BG_COLOR)
        plt.close()
        return path
    except Exception as e:
        plt.close("all")
        print(f"[charts] heatmap error: {e}")
        return None


def _plot_boxplots(df, cols, out_dir):
    try:
        n   = len(cols)
        fig, axes = plt.subplots(1, n, figsize=(4 * n, 5))
        if n == 1: axes = [axes]
        for ax, col in zip(axes, cols):
            data = df[col].dropna()
            bp = ax.boxplot(data, patch_artist=True, notch=False,
                            medianprops=dict(color="#ff4757", linewidth=2))
            bp["boxes"][0].set_facecolor(PALETTE[1])
            bp["boxes"][0].set_alpha(0.7)
            ax.set_title(col, fontsize=11, fontweight="bold")
            ax.set_xticks([])
            ax.grid(axis="y")
        fig.suptitle("Box Plots — Outlier Overview", fontsize=14, fontweight="bold", y=1.02)
        plt.tight_layout()
        path = str(out_dir / "chart_boxplots.png")
        plt.savefig(path, dpi=150, bbox_inches="tight", facecolor=BG_COLOR)
        plt.close()
        return path
    except Exception as e:
        plt.close("all")
        print(f"[charts] boxplot error: {e}")
        return None


def _plot_bar_chart(df, col, out_dir):
    try:
        vc = df[col].value_counts().head(12)
        fig, ax = plt.subplots(figsize=(8, 4))
        bars = ax.barh(vc.index[::-1], vc.values[::-1],
                       color=PALETTE[2], edgecolor="white", linewidth=0.5, alpha=0.85)
        for bar, val in zip(bars, vc.values[::-1]):
            ax.text(bar.get_width() + 0.3, bar.get_y() + bar.get_height()/2,
                    f"{val:,}", va="center", fontsize=10, color=TEXT_COLOR)
        ax.set_title(f"Top Values — {col}", fontsize=13, fontweight="bold", pad=10)
        ax.set_xlabel("Count")
        ax.grid(axis="x")
        ax.spines["top"].set_visible(False)
        ax.spines["right"].set_visible(False)
        plt.tight_layout()
        safe_col = col.replace("/", "_").replace(" ", "_")
        path = str(out_dir / f"chart_bar_{safe_col}.png")
        plt.savefig(path, dpi=150, bbox_inches="tight", facecolor=BG_COLOR)
        plt.close()
        return path
    except Exception as e:
        plt.close("all")
        print(f"[charts] bar error: {e}")
        return None


def _plot_time_series(df, dt_col, num_cols, out_dir):
    try:
        df_sorted = df.sort_values(dt_col)
        fig, ax = plt.subplots(figsize=(10, 4))
        for i, col in enumerate(num_cols):
            ax.plot(df_sorted[dt_col], df_sorted[col],
                    color=PALETTE[i], linewidth=1.8, label=col, alpha=0.9)
            # Moving average
            ma = df_sorted[col].rolling(window=max(3, len(df_sorted)//10), min_periods=1).mean()
            ax.plot(df_sorted[dt_col], ma,
                    color=PALETTE[i], linewidth=1, linestyle="--", alpha=0.5)
        ax.set_title("Time Series Trends", fontsize=14, fontweight="bold", pad=10)
        ax.set_xlabel(dt_col)
        ax.legend()
        ax.grid()
        fig.autofmt_xdate()
        plt.tight_layout()
        path = str(out_dir / "chart_timeseries.png")
        plt.savefig(path, dpi=150, bbox_inches="tight", facecolor=BG_COLOR)
        plt.close()
        return path
    except Exception as e:
        plt.close("all")
        print(f"[charts] timeseries error: {e}")
        return None


def _plot_scatter(df, col1, col2, out_dir):
    try:
        fig, ax = plt.subplots(figsize=(6, 5))
        ax.scatter(df[col1], df[col2], color=PALETTE[0], alpha=0.5, s=30, edgecolors="white", linewidths=0.3)
        # Trend line
        valid = df[[col1, col2]].dropna()
        if len(valid) >= 3:
            m, b = np.polyfit(valid[col1], valid[col2], 1)
            x_line = np.linspace(valid[col1].min(), valid[col1].max(), 100)
            ax.plot(x_line, m * x_line + b, color=PALETTE[4], linewidth=1.5, linestyle="--", alpha=0.8)
        ax.set_xlabel(col1)
        ax.set_ylabel(col2)
        ax.set_title(f"{col1} vs {col2}", fontsize=13, fontweight="bold", pad=10)
        ax.grid()
        plt.tight_layout()
        safe = f"{col1}_{col2}".replace("/", "_").replace(" ", "_")
        path = str(out_dir / f"chart_scatter_{safe}.png")
        plt.savefig(path, dpi=150, bbox_inches="tight", facecolor=BG_COLOR)
        plt.close()
        return path
    except Exception as e:
        plt.close("all")
        print(f"[charts] scatter error: {e}")
        return None


def _plot_pairplot(df, cols, out_dir):
    try:
        g = sns.pairplot(df[cols].dropna(), diag_kind="kde",
                         plot_kws={"color": PALETTE[0], "alpha": 0.4, "s": 20},
                         diag_kws={"color": PALETTE[1], "fill": True, "alpha": 0.5})
        g.figure.suptitle("Pair Plot", y=1.02, fontsize=14, fontweight="bold")
        path = str(out_dir / "chart_pairplot.png")
        plt.savefig(path, dpi=120, bbox_inches="tight", facecolor=BG_COLOR)
        plt.close()
        return path
    except Exception as e:
        plt.close("all")
        print(f"[charts] pairplot error: {e}")
        return None