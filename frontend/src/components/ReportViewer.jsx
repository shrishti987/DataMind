import { useState } from "react";

const API = "http://localhost:8000";

const C = {
  accent: "#1a1aff",
  accent2: "#6c63ff",
  green: "#00c48c",
  gold: "#f5a623",
  red: "#ff4757",
  ink: "#0a0a0f",
  ink2: "#2b2b38",
  ink3: "#5a5a72",
  bg: "#f7f6f2",
  white: "#ffffff",
  border: "rgba(10,10,15,0.1)",
};

const TABS = [
  { id: "summary",  label: "📋 Summary"    },
  { id: "insights", label: "💡 Insights"   },
  { id: "stats",    label: "📊 Statistics" },
  { id: "outliers", label: "🔍 Outliers"   },
  { id: "trends",   label: "📈 Trends"     },
  { id: "charts",   label: "🖼 Charts"     },
];

const sev = { high: C.red, medium: C.gold, low: C.green };

export default function ReportViewer({ insights, charts, job, jobId, onReset }) {
  const [tab, setTab] = useState("summary");

  const narrative  = insights?.narrative        || {};
  const eda        = insights?.eda_summary      || {};
  const outliers   = insights?.outliers?.outliers || [];
  const trends     = insights?.trends?.trends    || [];
  const clean      = insights?.clean_info        || {};
  const shape      = { rows: Object.values(eda)[0]?.count || "—", cols: Object.keys(eda).length };

  return (
    <div style={{ fontFamily: "'DM Sans',sans-serif" }}>

      {/* ── Top header ───────────────────────────────────────────────── */}
      <div style={{
        display: "flex", justifyContent: "space-between",
        alignItems: "flex-start", marginBottom: "28px",
        flexWrap: "wrap", gap: "12px",
      }}>
        <div>
          <p style={{ fontSize: "12px", fontWeight: "600", letterSpacing: ".1em", textTransform: "uppercase", color: C.green, marginBottom: "4px" }}>
            ✅ Analysis Complete
          </p>
          <h1 style={{ fontFamily: "'DM Serif Display',serif", fontSize: "clamp(24px,4vw,38px)", color: C.ink, marginBottom: "4px" }}>
            {job?.filename}
          </h1>
          <p style={{ fontSize: "14px", color: C.ink3 }}>
            {shape.rows !== "—" ? `${Number(shape.rows).toLocaleString()} rows` : ""} · {Object.keys(eda).length} numeric columns · {charts.length} charts generated
          </p>
        </div>

        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <a
            href={`${API}/api/report/${jobId}`}
            target="_blank"
            rel="noreferrer"
            style={{
              background: C.ink, color: "#fff",
              padding: "11px 20px", borderRadius: "10px",
              textDecoration: "none", fontWeight: "600",
              fontSize: "14px", display: "flex", alignItems: "center", gap: "6px",
            }}
          >
            📄 Download PDF
          </a>
          <button
            onClick={onReset}
            style={{
              background: "transparent", border: `1px solid ${C.border}`,
              padding: "11px 20px", borderRadius: "10px",
              cursor: "pointer", fontSize: "14px",
              fontWeight: "500", color: C.ink2,
              fontFamily: "'DM Sans',sans-serif",
            }}
          >
            ↩ New File
          </button>
        </div>
      </div>

      {/* ── Stat cards ───────────────────────────────────────────────── */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
        gap: "12px", marginBottom: "28px",
      }}>
        {[
          ["Rows",         shape.rows !== "—" ? Number(shape.rows).toLocaleString() : "—", C.accent],
          ["Numeric Cols", Object.keys(eda).length,                                         C.accent2],
          ["Missing Fixed", clean.missing_fixed || 0,                                       C.green],
          ["Duplicates",   clean.duplicates_removed || 0,                                   C.gold],
          ["Outlier Cols", outliers.length,                                                  C.red],
          ["Charts Made",  charts.length,                                                    C.ink2],
        ].map(([label, val, color]) => (
          <div key={label} style={{
            background: C.white, border: `1px solid ${C.border}`,
            borderRadius: "12px", padding: "16px",
          }}>
            <p style={{ fontSize: "12px", color: C.ink3, marginBottom: "6px" }}>{label}</p>
            <p style={{ fontSize: "24px", fontWeight: "600", color }}>{val}</p>
          </div>
        ))}
      </div>

      {/* ── Tab bar ──────────────────────────────────────────────────── */}
      <div style={{
        display: "flex", gap: "4px",
        background: C.white, border: `1px solid ${C.border}`,
        borderRadius: "12px", padding: "4px",
        marginBottom: "24px", overflowX: "auto",
      }}>
        {TABS.map(({ id, label }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            style={{
              padding: "10px 16px", borderRadius: "8px",
              border: "none", cursor: "pointer",
              fontSize: "14px", fontWeight: "500",
              whiteSpace: "nowrap",
              fontFamily: "'DM Sans',sans-serif",
              background: tab === id ? C.accent : "transparent",
              color:      tab === id ? "#fff"   : C.ink3,
              transition: "all .15s",
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {/* ── Tab content ──────────────────────────────────────────────── */}
      {tab === "summary"  && <SummaryTab  narrative={narrative} clean={clean} />}
      {tab === "insights" && <InsightsTab narrative={narrative} />}
      {tab === "stats"    && <StatsTab    eda={eda} />}
      {tab === "outliers" && <OutliersTab outliers={outliers} />}
      {tab === "trends"   && <TrendsTab   trends={trends} />}
      {tab === "charts"   && <ChartsTab   charts={charts} />}
    </div>
  );
}

// ── Summary Tab ───────────────────────────────────────────────────────────────
function SummaryTab({ narrative, clean }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: "20px" }}>
      <Card title="Executive Summary">
        <p style={{ fontSize: "16px", color: C.ink2, lineHeight: 1.8 }}>
          {narrative.executive_summary || "No summary available."}
        </p>
        {narrative.data_quality_note && (
          <div style={{
            marginTop: "16px", background: C.bg,
            borderRadius: "8px", padding: "12px 16px",
            fontSize: "14px", color: C.ink3,
            borderLeft: `3px solid ${C.accent}`,
          }}>
            <strong>Data Quality:</strong> {narrative.data_quality_note}
          </div>
        )}
      </Card>

      <Card title="Cleaning Report">
        {[
          ["Missing values fixed",   clean.missing_fixed       || 0],
          ["Duplicates removed",     clean.duplicates_removed  || 0],
          ["Type conversions",       (clean.type_conversions   || []).length],
          ["Columns dropped",        (clean.columns_dropped    || []).length],
          ["Original rows",          clean.original_rows       || "—"],
          ["Final rows",             clean.final_rows          || "—"],
        ].map(([k, v]) => (
          <div key={k} style={{
            display: "flex", justifyContent: "space-between",
            padding: "10px 0", borderBottom: `1px solid ${C.border}`,
          }}>
            <span style={{ fontSize: "14px", color: C.ink3 }}>{k}</span>
            <span style={{ fontSize: "14px", fontWeight: "600", color: C.ink }}>{v}</span>
          </div>
        ))}
      </Card>
    </div>
  );
}

// ── Insights Tab ──────────────────────────────────────────────────────────────
function InsightsTab({ narrative }) {
  const colors = [C.accent, C.accent2, C.green, C.gold, C.red];
  const insights = narrative.key_insights || [];

  if (!insights.length) return <Empty msg="No insights generated yet." />;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      {insights.map((ins, i) => (
        <div key={i} style={{
          background: C.white, border: `1px solid ${C.border}`,
          borderRadius: "14px", padding: "24px",
          display: "flex", gap: "20px",
        }}>
          <div style={{
            fontSize: "28px", fontWeight: "700",
            color: colors[i % 5],
            fontFamily: "'DM Serif Display',serif",
            minWidth: "40px", lineHeight: 1,
          }}>
            {String(i + 1).padStart(2, "0")}
          </div>
          <div>
            <h3 style={{ fontSize: "17px", fontWeight: "600", color: C.ink, marginBottom: "8px" }}>
              {ins.title}
            </h3>
            <p style={{ fontSize: "15px", color: C.ink3, lineHeight: 1.7 }}>
              {ins.description}
            </p>
          </div>
        </div>
      ))}

      {(narrative.recommendations || []).length > 0 && (
        <Card title="Recommendations">
          {narrative.recommendations.map((r, i) => (
            <div key={i} style={{
              display: "flex", gap: "10px",
              padding: "12px 0", borderBottom: `1px solid ${C.border}`,
            }}>
              <span style={{ color: C.accent, fontWeight: "700", fontSize: "16px" }}>→</span>
              <p style={{ fontSize: "15px", color: C.ink2, lineHeight: 1.6 }}>{r}</p>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}

// ── Stats Tab ─────────────────────────────────────────────────────────────────
function StatsTab({ eda }) {
  const cols = Object.keys(eda);
  if (!cols.length) return <Empty msg="No numeric columns found in this dataset." />;

  return (
    <div style={{ overflowX: "auto" }}>
      <table style={{
        width: "100%", borderCollapse: "collapse",
        background: C.white, borderRadius: "14px",
        overflow: "hidden", fontSize: "14px",
        border: `1px solid ${C.border}`,
      }}>
        <thead>
          <tr style={{ background: C.accent }}>
            {["Column", "Count", "Mean", "Median", "Std Dev", "Min", "Max", "Skew"].map((h) => (
              <th key={h} style={{ padding: "13px 14px", color: "#fff", textAlign: "left", fontWeight: "600", whiteSpace: "nowrap" }}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {cols.map((col, i) => {
            const s = eda[col];
            const skew = Number(s.skewness || 0);
            return (
              <tr key={col} style={{ background: i % 2 === 0 ? C.white : C.bg }}>
                <td style={{ padding: "11px 14px", fontWeight: "600", color: C.ink }}>{col}</td>
                <td style={{ padding: "11px 14px", color: C.ink2 }}>{Number(s.count || 0).toLocaleString()}</td>
                <td style={{ padding: "11px 14px", color: C.ink2 }}>{Number(s.mean   || 0).toFixed(2)}</td>
                <td style={{ padding: "11px 14px", color: C.ink2 }}>{Number(s.median || 0).toFixed(2)}</td>
                <td style={{ padding: "11px 14px", color: C.ink2 }}>{Number(s.std    || 0).toFixed(2)}</td>
                <td style={{ padding: "11px 14px", color: C.ink2 }}>{Number(s.min    || 0).toFixed(2)}</td>
                <td style={{ padding: "11px 14px", color: C.ink2 }}>{Number(s.max    || 0).toFixed(2)}</td>
                <td style={{ padding: "11px 14px", color: Math.abs(skew) > 1 ? C.gold : C.ink2, fontWeight: Math.abs(skew) > 1 ? "600" : "400" }}>
                  {skew.toFixed(2)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// ── Outliers Tab ──────────────────────────────────────────────────────────────
function OutliersTab({ outliers }) {
  if (!outliers.length) return (
    <Empty msg="✨ No significant outliers detected. Your data looks clean!" />
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
      {outliers.map((o, i) => (
        <div key={i} style={{
          background: C.white, border: `1px solid ${C.border}`,
          borderRadius: "14px", padding: "22px 24px",
        }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
            <span style={{ fontWeight: "600", fontSize: "17px", color: C.ink }}>{o.column}</span>
            <span style={{
              padding: "4px 12px", borderRadius: "999px",
              fontSize: "12px", fontWeight: "700",
              background: `${sev[o.severity] || C.ink3}18`,
              color: sev[o.severity] || C.ink3,
              textTransform: "uppercase", letterSpacing: ".06em",
            }}>
              {o.severity}
            </span>
          </div>

          <p style={{ fontSize: "14px", color: C.ink3, lineHeight: 1.7, marginBottom: "14px" }}>
            {o.explanation}
          </p>

          <div style={{ display: "flex", gap: "24px", flexWrap: "wrap", fontSize: "13px", color: C.ink3 }}>
            <span>📌 <strong style={{ color: C.ink }}>{o.count}</strong> outliers ({o.percentage}%)</span>
            <span>📐 Bounds: <strong style={{ color: C.ink }}>[{o.lower_bound}, {o.upper_bound}]</strong></span>
            <span>IQR method: <strong style={{ color: C.ink }}>{o.iqr_count}</strong></span>
            <span>Z-score method: <strong style={{ color: C.ink }}>{o.zscore_count}</strong></span>
          </div>

          {o.sample_values?.length > 0 && (
            <div style={{ marginTop: "12px", display: "flex", gap: "6px", flexWrap: "wrap" }}>
              <span style={{ fontSize: "12px", color: C.ink3 }}>Samples:</span>
              {o.sample_values.map((v, j) => (
                <span key={j} style={{
                  fontSize: "12px", padding: "2px 8px",
                  background: C.bg, borderRadius: "6px",
                  border: `1px solid ${C.border}`, color: C.ink2,
                }}>
                  {v}
                </span>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// ── Trends Tab ────────────────────────────────────────────────────────────────
function TrendsTab({ trends }) {
  if (!trends.length) return <Empty msg="No significant trends found in this dataset." />;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
      {trends.map((t, i) => (
        <div key={i} style={{
          background: C.white, border: `1px solid ${C.border}`,
          borderRadius: "14px", padding: "22px 24px",
          display: "flex", justifyContent: "space-between",
          alignItems: "center", flexWrap: "wrap", gap: "16px",
        }}>
          <div>
            <span style={{ fontWeight: "600", fontSize: "17px", color: C.ink, display: "block", marginBottom: "8px" }}>
              {t.column}
            </span>
            <div style={{ display: "flex", gap: "20px", flexWrap: "wrap", fontSize: "13px", color: C.ink3 }}>
              <span>R² = <strong style={{ color: C.ink }}>{Number(t.r_squared || 0).toFixed(3)}</strong></span>
              <span>p-value = <strong style={{ color: C.ink }}>{Number(t.p_value || 0).toFixed(4)}</strong></span>
              {t.growth_pct !== undefined && (
                <span>Growth: <strong style={{ color: t.growth_pct >= 0 ? C.green : C.red }}>
                  {t.growth_pct > 0 ? "+" : ""}{t.growth_pct}%
                </strong></span>
              )}
              {t.start_value !== undefined && (
                <span>Start → End: <strong style={{ color: C.ink }}>{t.start_value} → {t.end_value}</strong></span>
              )}
            </div>
            {t.note && (
              <p style={{ fontSize: "12px", color: C.ink3, marginTop: "6px", fontStyle: "italic" }}>{t.note}</p>
            )}
          </div>

          <div style={{ textAlign: "center", minWidth: "80px" }}>
            <div style={{ fontSize: "32px", lineHeight: 1 }}>
              {t.direction === "upward" ? "↑" : "↓"}
            </div>
            <div style={{ fontSize: "13px", fontWeight: "600", color: t.direction === "upward" ? C.green : C.red, marginTop: "4px" }}>
              {t.direction}
            </div>
            {t.significant && (
              <div style={{ fontSize: "11px", color: C.accent, marginTop: "4px" }}>✓ Significant</div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Charts Tab ────────────────────────────────────────────────────────────────
function ChartsTab({ charts }) {
  const [enlarged, setEnlarged] = useState(null);

  if (!charts.length) return <Empty msg="No charts generated for this dataset." />;

  return (
    <>
      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(400px, 1fr))",
        gap: "20px",
      }}>
        {charts.map((url, i) => (
          <div
            key={i}
            onClick={() => setEnlarged(url)}
            style={{
              background: C.white, border: `1px solid ${C.border}`,
              borderRadius: "14px", overflow: "hidden",
              cursor: "zoom-in", transition: "transform .2s",
            }}
            onMouseEnter={e => e.currentTarget.style.transform = "scale(1.01)"}
            onMouseLeave={e => e.currentTarget.style.transform = "scale(1)"}
          >
            <img
              src={`${API}${url}`}
              alt={`Chart ${i + 1}`}
              style={{ width: "100%", display: "block" }}
            />
            <div style={{ padding: "10px 14px", fontSize: "12px", color: C.ink3 }}>
              🔍 Click to enlarge
            </div>
          </div>
        ))}
      </div>

      {/* Lightbox */}
      {enlarged && (
        <div
          onClick={() => setEnlarged(null)}
          style={{
            position: "fixed", inset: 0,
            background: "rgba(10,10,15,0.85)",
            display: "flex", alignItems: "center", justifyContent: "center",
            zIndex: 999, cursor: "zoom-out", padding: "24px",
          }}
        >
          <img
            src={`${API}${enlarged}`}
            alt="Enlarged chart"
            style={{ maxWidth: "90vw", maxHeight: "90vh", borderRadius: "12px" }}
          />
        </div>
      )}
    </>
  );
}

// ── Shared helpers ────────────────────────────────────────────────────────────
function Card({ title, children }) {
  return (
    <div style={{
      background: C.white, border: `1px solid ${C.border}`,
      borderRadius: "14px", padding: "24px",
    }}>
      {title && (
        <h3 style={{
          fontSize: "16px", fontWeight: "600", color: C.ink,
          marginBottom: "16px", paddingBottom: "12px",
          borderBottom: `1px solid ${C.border}`,
        }}>
          {title}
        </h3>
      )}
      {children}
    </div>
  );
}

function Empty({ msg }) {
  return (
    <div style={{ textAlign: "center", padding: "64px 24px", color: C.ink3 }}>
      <div style={{ fontSize: "40px", marginBottom: "12px" }}>✨</div>
      <p style={{ fontSize: "16px" }}>{msg}</p>
    </div>
  );
}