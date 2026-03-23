import { useState, useEffect, useRef } from "react";

const API = "http://localhost:8000";

// ── Colours ─────────────────────────────────────────────────────────────────
const C = {
  accent: "#1a1aff", accent2: "#6c63ff",
  green: "#00c48c", gold: "#f5a623", red: "#ff4757",
  ink: "#0a0a0f", ink2: "#2b2b38", ink3: "#5a5a72",
  bg: "#f7f6f2", white: "#ffffff", border: "rgba(10,10,15,0.1)",
};

const sev = { high: C.red, medium: C.gold, low: C.green };

export default function App() {
  const [view, setView]       = useState("upload"); // upload | analyzing | dashboard
  const [jobId, setJobId]     = useState(null);
  const [job, setJob]         = useState(null);
  const [insights, setInsights] = useState(null);
  const [charts, setCharts]   = useState([]);
  const [error, setError]     = useState(null);
  const pollRef               = useRef(null);

  // ── Upload ────────────────────────────────────────────────────────────────
  async function handleUpload(file) {
    setError(null);
    const form = new FormData();
    form.append("file", file);
    try {
      const res = await fetch(`${API}/api/upload`, { method: "POST", body: form });
      if (!res.ok) {
        const e = await res.json();
        throw new Error(e.detail || "Upload failed");
      }
      const data = await res.json();
      setJobId(data.job_id);
      setView("analyzing");
    } catch (e) {
      setError(e.message);
    }
  }

  // ── Poll status ───────────────────────────────────────────────────────────
  useEffect(() => {
    if (!jobId || view !== "analyzing") return;
    pollRef.current = setInterval(async () => {
      try {
        const res = await fetch(`${API}/api/status/${jobId}`);
        const data = await res.json();
        setJob(data);
        if (data.status === "done") {
          clearInterval(pollRef.current);
          // Fetch insights + charts
          const [ins, ch] = await Promise.all([
            fetch(`${API}/api/insights/${jobId}`).then(r => r.json()),
            fetch(`${API}/api/charts/${jobId}`).then(r => r.json()),
          ]);
          setInsights(ins);
          setCharts(ch.charts || []);
          setView("dashboard");
        } else if (data.status === "error") {
          clearInterval(pollRef.current);
          setError(data.error || "Analysis failed");
          setView("upload");
        }
      } catch {}
    }, 1500);
    return () => clearInterval(pollRef.current);
  }, [jobId, view]);

  if (view === "upload")     return <UploadScreen onUpload={handleUpload} error={error} />;
  if (view === "analyzing")  return <AnalyzingScreen job={job} />;
  if (view === "dashboard")  return (
    <Dashboard insights={insights} charts={charts} job={job} jobId={jobId}
               onReset={() => { setView("upload"); setJobId(null); setJob(null); setInsights(null); setCharts([]); }} />
  );
}

// ── Upload Screen ─────────────────────────────────────────────────────────────
function UploadScreen({ onUpload, error }) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef();

  function handleDrop(e) {
    e.preventDefault(); setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) onUpload(file);
  }

  return (
    <div style={{ minHeight:"100vh", background:C.bg, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:"24px", fontFamily:"'DM Sans',sans-serif" }}>
      <NavBar />
      <div style={{ marginTop:"80px", width:"100%", maxWidth:"600px" }}>
        <p style={{ fontSize:"12px", fontWeight:"600", letterSpacing:".1em", textTransform:"uppercase", color:C.accent, marginBottom:"8px" }}>AI Hackathon Lucknow 2026</p>
        <h1 style={{ fontFamily:"'DM Serif Display',serif", fontSize:"clamp(36px,6vw,64px)", lineHeight:1.05, color:C.ink, marginBottom:"12px" }}>Your Analyst<br/><em style={{color:C.accent}}>in a Box</em></h1>
        <p style={{ fontSize:"18px", color:C.ink3, marginBottom:"40px", fontWeight:300 }}>Upload any CSV — get a full AI-powered insights report in ~10 seconds.</p>

        <div
          onDragOver={e=>{e.preventDefault();setDragging(true)}}
          onDragLeave={()=>setDragging(false)}
          onDrop={handleDrop}
          onClick={()=>inputRef.current.click()}
          style={{
            border:`2px dashed ${dragging ? C.accent : C.border}`,
            borderRadius:"16px", padding:"48px 32px", textAlign:"center",
            cursor:"pointer", background:dragging?"rgba(26,26,255,.03)":C.white,
            transition:"all .2s",
          }}
        >
          <div style={{ width:"52px", height:"52px", borderRadius:"14px", background:"rgba(26,26,255,.08)", display:"flex", alignItems:"center", justifyContent:"center", margin:"0 auto 14px", fontSize:"24px" }}>📊</div>
          <p style={{ fontWeight:"600", color:C.ink, marginBottom:"4px" }}>Drop your CSV or XLSX here</p>
          <p style={{ fontSize:"14px", color:C.ink3 }}>or click to browse · max 100 MB</p>
          <input ref={inputRef} type="file" accept=".csv,.xlsx,.xls" style={{display:"none"}} onChange={e=>e.target.files[0]&&onUpload(e.target.files[0])} />
        </div>

        {error && <div style={{ marginTop:"16px", padding:"12px 16px", background:"rgba(255,71,87,.08)", border:"1px solid rgba(255,71,87,.2)", borderRadius:"10px", color:C.red, fontSize:"14px" }}>⚠️ {error}</div>}

        <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:"12px", marginTop:"28px" }}>
          {[["🧹","Clean"],["📈","Analyze"],["📊","Visualize"],["📄","Report"]].map(([icon,label])=>(
            <div key={label} style={{ background:C.white, border:`1px solid ${C.border}`, borderRadius:"10px", padding:"14px 8px", textAlign:"center" }}>
              <div style={{ fontSize:"20px", marginBottom:"4px" }}>{icon}</div>
              <p style={{ fontSize:"12px", fontWeight:"600", color:C.ink2 }}>{label}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Analyzing Screen ──────────────────────────────────────────────────────────
function AnalyzingScreen({ job }) {
  const steps = job?.steps || [];
  return (
    <div style={{ minHeight:"100vh", background:C.bg, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:"24px", fontFamily:"'DM Sans',sans-serif" }}>
      <NavBar />
      <div style={{ marginTop:"80px", width:"100%", maxWidth:"520px", textAlign:"center" }}>
        <div style={{ width:"64px", height:"64px", borderRadius:"18px", background:C.accent, display:"flex", alignItems:"center", justifyContent:"center", margin:"0 auto 24px", fontSize:"28px" }}>🤖</div>
        <h2 style={{ fontFamily:"'DM Serif Display',serif", fontSize:"32px", color:C.ink, marginBottom:"8px" }}>Analyzing your data…</h2>
        <p style={{ color:C.ink3, marginBottom:"36px" }}>The AI agent is running your full analysis pipeline.</p>

        <div style={{ display:"flex", flexDirection:"column", gap:"10px" }}>
          {steps.map(s => (
            <div key={s.id} style={{ background:C.white, border:`1px solid ${C.border}`, borderRadius:"10px", padding:"14px 18px", display:"flex", alignItems:"center", gap:"14px" }}>
              <StepIcon status={s.status} />
              <span style={{ fontSize:"15px", fontWeight:s.status==="running"?"600":"400", color: s.status==="running"?C.accent : s.status==="done"?C.green : C.ink3 }}>{s.name}</span>
              {s.status==="running" && <span style={{ marginLeft:"auto", fontSize:"12px", color:C.accent }}>Running…</span>}
              {s.status==="done"    && <span style={{ marginLeft:"auto", fontSize:"12px", color:C.green }}>✓ Done</span>}
            </div>
          ))}
        </div>

        <div style={{ marginTop:"24px", background:C.white, border:`1px solid ${C.border}`, borderRadius:"10px", overflow:"hidden", height:"6px" }}>
          <div style={{ height:"100%", background:C.accent, transition:"width .5s", width:`${Math.round((steps.filter(s=>s.status==="done").length / Math.max(steps.length,1))*100)}%` }} />
        </div>
      </div>
    </div>
  );
}

function StepIcon({ status }) {
  if (status === "done")    return <span style={{ fontSize:"16px" }}>✅</span>;
  if (status === "running") return <span style={{ fontSize:"16px", animation:"spin 1s linear infinite" }}>⚙️</span>;
  if (status === "error")   return <span style={{ fontSize:"16px" }}>❌</span>;
  return <span style={{ width:"18px", height:"18px", borderRadius:"50%", border:`2px solid ${C.border}`, display:"inline-block" }} />;
}

// ── Dashboard ────────────────────────────────────────────────────────────────
function Dashboard({ insights, charts, job, jobId, onReset }) {
  const [tab, setTab] = useState("summary");
  const narrative    = insights?.narrative || {};
  const eda          = insights?.eda_summary || {};
  const outliers     = insights?.outliers?.outliers || [];
  const trends       = insights?.trends?.trends || [];
  const clean        = insights?.clean_info || {};

  return (
    <div style={{ minHeight:"100vh", background:C.bg, fontFamily:"'DM Sans',sans-serif" }}>
      <NavBar />
      <div style={{ maxWidth:"1200px", margin:"0 auto", padding:"100px 24px 60px" }}>

        {/* Header */}
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:"32px", flexWrap:"wrap", gap:"12px" }}>
          <div>
            <p style={{ fontSize:"12px", fontWeight:"600", letterSpacing:".1em", textTransform:"uppercase", color:C.accent }}>Analysis Complete</p>
            <h1 style={{ fontFamily:"'DM Serif Display',serif", fontSize:"clamp(28px,4vw,42px)", color:C.ink }}>{job?.filename}</h1>
          </div>
          <div style={{ display:"flex", gap:"10px" }}>
            <a href={`${API}/api/report/${jobId}`} target="_blank" rel="noreferrer"
               style={{ background:C.ink, color:"#fff", padding:"12px 20px", borderRadius:"10px", textDecoration:"none", fontWeight:"600", fontSize:"15px", display:"flex", alignItems:"center", gap:"6px" }}>
              📄 Download PDF
            </a>
            <button onClick={onReset} style={{ background:"transparent", border:`1px solid ${C.border}`, padding:"12px 20px", borderRadius:"10px", cursor:"pointer", fontSize:"15px", fontWeight:"500", color:C.ink2 }}>
              ↩ New File
            </button>
          </div>
        </div>

        {/* Stat cards */}
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(160px,1fr))", gap:"12px", marginBottom:"32px" }}>
          {[
            ["Rows",       `${insights?.eda_summary ? Object.values(eda)[0]?.count || "—" : "—"}`],
            ["Columns",    job?.steps ? String(Object.keys(eda).length + (insights?.categorical_summary ? Object.keys(insights.categorical_summary).length : 0)) : "—"],
            ["Cleaned",    `${clean.missing_fixed || 0} fixed`],
            ["Outliers",   `${outliers.length} cols`],
            ["Trends",     `${trends.length} found`],
            ["Charts",     `${charts.length} generated`],
          ].map(([label, val]) => (
            <div key={label} style={{ background:C.white, border:`1px solid ${C.border}`, borderRadius:"12px", padding:"16px" }}>
              <p style={{ fontSize:"13px", color:C.ink3, marginBottom:"4px" }}>{label}</p>
              <p style={{ fontSize:"22px", fontWeight:"600", color:C.ink }}>{val}</p>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div style={{ display:"flex", gap:"4px", background:C.white, border:`1px solid ${C.border}`, borderRadius:"12px", padding:"4px", marginBottom:"28px", overflowX:"auto" }}>
          {[["summary","📋 Summary"],["insights","💡 Insights"],["stats","📊 Statistics"],["outliers","🔍 Outliers"],["trends","📈 Trends"],["charts","🖼 Charts"]].map(([id,label])=>(
            <button key={id} onClick={()=>setTab(id)} style={{
              padding:"10px 18px", borderRadius:"8px", border:"none", cursor:"pointer", fontSize:"14px", fontWeight:"500", whiteSpace:"nowrap",
              background: tab===id ? C.accent : "transparent",
              color:       tab===id ? "#fff"  : C.ink3,
              transition: "all .15s",
            }}>{label}</button>
          ))}
        </div>

        {/* Tab content */}
        {tab === "summary"  && <SummaryTab  narrative={narrative} clean={clean} />}
        {tab === "insights" && <InsightsTab narrative={narrative} />}
        {tab === "stats"    && <StatsTab    eda={eda} />}
        {tab === "outliers" && <OutliersTab outliers={outliers} />}
        {tab === "trends"   && <TrendsTab   trends={trends} />}
        {tab === "charts"   && <ChartsTab   charts={charts} />}
      </div>
    </div>
  );
}

// ── Tab Components ────────────────────────────────────────────────────────────

function SummaryTab({ narrative, clean }) {
  return (
    <div style={{ display:"grid", gridTemplateColumns:"2fr 1fr", gap:"24px" }}>
      <Card title="Executive Summary">
        <p style={{ fontSize:"16px", color:C.ink2, lineHeight:1.8 }}>{narrative.executive_summary || "N/A"}</p>
        {narrative.data_quality_note && (
          <div style={{ marginTop:"16px", background:C.bg, borderRadius:"8px", padding:"12px 16px", fontSize:"14px", color:C.ink3, borderLeft:`3px solid ${C.accent}` }}>
            <strong>Data Quality:</strong> {narrative.data_quality_note}
          </div>
        )}
      </Card>
      <Card title="Cleaning Report">
        {[
          ["Missing values fixed", clean.missing_fixed || 0],
          ["Duplicates removed",   clean.duplicates_removed || 0],
          ["Type conversions",     (clean.type_conversions||[]).length],
          ["Columns dropped",      (clean.columns_dropped||[]).length],
        ].map(([k,v])=>(
          <div key={k} style={{ display:"flex", justifyContent:"space-between", padding:"10px 0", borderBottom:`1px solid ${C.border}` }}>
            <span style={{ fontSize:"14px", color:C.ink3 }}>{k}</span>
            <span style={{ fontSize:"14px", fontWeight:"600", color:C.ink }}>{v}</span>
          </div>
        ))}
      </Card>
    </div>
  );
}

function InsightsTab({ narrative }) {
  const colors = [C.accent, C.accent2, C.green, C.gold, C.red];
  return (
    <div style={{ display:"flex", flexDirection:"column", gap:"16px" }}>
      {(narrative.key_insights||[]).map((ins, i) => (
        <div key={i} style={{ background:C.white, border:`1px solid ${C.border}`, borderRadius:"14px", padding:"24px", display:"flex", gap:"20px" }}>
          <div style={{ fontSize:"28px", fontWeight:"700", color:colors[i%5], fontFamily:"'DM Serif Display',serif", minWidth:"40px" }}>{String(i+1).padStart(2,"0")}</div>
          <div>
            <h3 style={{ fontSize:"17px", fontWeight:"600", color:C.ink, marginBottom:"6px" }}>{ins.title}</h3>
            <p style={{ fontSize:"15px", color:C.ink3, lineHeight:1.7 }}>{ins.description}</p>
          </div>
        </div>
      ))}
      {(narrative.recommendations||[]).length > 0 && (
        <Card title="Recommendations">
          {narrative.recommendations.map((r,i) => (
            <div key={i} style={{ display:"flex", gap:"10px", padding:"10px 0", borderBottom:`1px solid ${C.border}` }}>
              <span style={{ color:C.accent, fontWeight:"700" }}>→</span>
              <p style={{ fontSize:"15px", color:C.ink2 }}>{r}</p>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}

function StatsTab({ eda }) {
  const cols = Object.keys(eda);
  if (!cols.length) return <Empty msg="No numeric columns found." />;
  return (
    <div style={{ overflowX:"auto" }}>
      <table style={{ width:"100%", borderCollapse:"collapse", background:C.white, borderRadius:"14px", overflow:"hidden", fontSize:"14px" }}>
        <thead>
          <tr style={{ background:C.accent }}>
            {["Column","Count","Mean","Median","Std","Min","Max","Skew"].map(h=>(
              <th key={h} style={{ padding:"12px 14px", color:"#fff", textAlign:"left", fontWeight:"600" }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {cols.map((col,i) => {
            const s = eda[col];
            return (
              <tr key={col} style={{ background: i%2===0 ? C.white : C.bg }}>
                <td style={{ padding:"11px 14px", fontWeight:"500", color:C.ink }}>{col}</td>
                <td style={{ padding:"11px 14px", color:C.ink2 }}>{s.count?.toLocaleString()}</td>
                <td style={{ padding:"11px 14px", color:C.ink2 }}>{Number(s.mean).toFixed(2)}</td>
                <td style={{ padding:"11px 14px", color:C.ink2 }}>{Number(s.median).toFixed(2)}</td>
                <td style={{ padding:"11px 14px", color:C.ink2 }}>{Number(s.std).toFixed(2)}</td>
                <td style={{ padding:"11px 14px", color:C.ink2 }}>{Number(s.min).toFixed(2)}</td>
                <td style={{ padding:"11px 14px", color:C.ink2 }}>{Number(s.max).toFixed(2)}</td>
                <td style={{ padding:"11px 14px", color: Math.abs(s.skewness)>1?C.gold:C.ink2 }}>{Number(s.skewness).toFixed(2)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function OutliersTab({ outliers }) {
  if (!outliers.length) return <Empty msg="No significant outliers detected. Your data is clean!" />;
  return (
    <div style={{ display:"flex", flexDirection:"column", gap:"14px" }}>
      {outliers.map((o,i) => (
        <div key={i} style={{ background:C.white, border:`1px solid ${C.border}`, borderRadius:"12px", padding:"20px 24px" }}>
          <div style={{ display:"flex", justifyContent:"space-between", marginBottom:"10px" }}>
            <span style={{ fontWeight:"600", fontSize:"16px", color:C.ink }}>{o.column}</span>
            <span style={{ padding:"4px 12px", borderRadius:"999px", fontSize:"12px", fontWeight:"700", background:`${sev[o.severity]}15`, color:sev[o.severity] }}>{o.severity?.toUpperCase()}</span>
          </div>
          <p style={{ fontSize:"14px", color:C.ink3, marginBottom:"12px" }}>{o.explanation}</p>
          <div style={{ display:"flex", gap:"24px", fontSize:"13px" }}>
            <span><strong>{o.count}</strong> outliers ({o.percentage}%)</span>
            <span>Bounds: [{o.lower_bound}, {o.upper_bound}]</span>
            <span>IQR: {o.iqr_count} | Z-score: {o.zscore_count}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

function TrendsTab({ trends }) {
  if (!trends.length) return <Empty msg="No significant trends found in this dataset." />;
  return (
    <div style={{ display:"flex", flexDirection:"column", gap:"14px" }}>
      {trends.map((t,i) => (
        <div key={i} style={{ background:C.white, border:`1px solid ${C.border}`, borderRadius:"12px", padding:"20px 24px", display:"flex", justifyContent:"space-between", alignItems:"center", flexWrap:"wrap", gap:"16px" }}>
          <div>
            <span style={{ fontWeight:"600", fontSize:"16px", color:C.ink }}>{t.column}</span>
            <div style={{ display:"flex", gap:"16px", marginTop:"8px", fontSize:"13px", color:C.ink3 }}>
              <span>R² = {Number(t.r_squared).toFixed(3)}</span>
              <span>p = {Number(t.p_value).toFixed(4)}</span>
              {t.growth_pct !== undefined && <span>Growth: <strong style={{ color: t.growth_pct>=0?C.green:C.red }}>{t.growth_pct>0?"+":""}{t.growth_pct}%</strong></span>}
            </div>
          </div>
          <div style={{ textAlign:"right" }}>
            <div style={{ fontSize:"24px" }}>{t.direction==="upward" ? "↑" : "↓"}</div>
            <div style={{ fontSize:"13px", fontWeight:"600", color: t.direction==="upward"?C.green:C.red }}>{t.direction}</div>
            {t.significant && <div style={{ fontSize:"12px", color:C.accent, marginTop:"2px" }}>✓ Statistically significant</div>}
          </div>
        </div>
      ))}
    </div>
  );
}

function ChartsTab({ charts }) {
  if (!charts.length) return <Empty msg="No charts generated yet." />;
  return (
    <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(420px,1fr))", gap:"20px" }}>
      {charts.map((url,i) => (
        <div key={i} style={{ background:C.white, border:`1px solid ${C.border}`, borderRadius:"14px", overflow:"hidden" }}>
          <img src={`${API}${url}`} alt={`Chart ${i+1}`} style={{ width:"100%", display:"block" }} />
        </div>
      ))}
    </div>
  );
}

// ── Shared components ─────────────────────────────────────────────────────────
function Card({ title, children }) {
  return (
    <div style={{ background:C.white, border:`1px solid ${C.border}`, borderRadius:"14px", padding:"24px" }}>
      {title && <h3 style={{ fontSize:"16px", fontWeight:"600", color:C.ink, marginBottom:"16px", paddingBottom:"12px", borderBottom:`1px solid ${C.border}` }}>{title}</h3>}
      {children}
    </div>
  );
}

function Empty({ msg }) {
  return (
    <div style={{ textAlign:"center", padding:"60px", color:C.ink3, fontSize:"16px" }}>
      <div style={{ fontSize:"40px", marginBottom:"12px" }}>✨</div>
      {msg}
    </div>
  );
}

function NavBar() {
  return (
    <nav style={{ position:"fixed", top:0, left:0, right:0, zIndex:100, background:"rgba(247,246,242,.9)", backdropFilter:"blur(12px)", borderBottom:`1px solid ${C.border}`, padding:"14px 5%", display:"flex", alignItems:"center", justifyContent:"space-between" }}>
      <span style={{ fontFamily:"'DM Serif Display',serif", fontSize:"20px", color:C.ink }}>DataMind</span>
      <span style={{ fontSize:"13px", color:C.ink3 }}>AI Hackathon Lucknow · 2026</span>
    </nav>
  );
}