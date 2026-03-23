import { useEffect, useState } from "react";

const C = {
  accent: "#1a1aff",
  green: "#00c48c",
  red: "#ff4757",
  gold: "#f5a623",
  ink: "#0a0a0f",
  ink2: "#2b2b38",
  ink3: "#5a5a72",
  bg: "#f7f6f2",
  white: "#ffffff",
  border: "rgba(10,10,15,0.1)",
};

const STATUS_CONFIG = {
  pending: { icon: "○",  color: C.ink3,   bg: "transparent",          label: "Waiting"  },
  running: { icon: "⚙️", color: C.accent, bg: "rgba(26,26,255,0.06)", label: "Running…" },
  done:    { icon: "✅", color: C.green,  bg: "rgba(0,196,140,0.06)", label: "Done"     },
  error:   { icon: "❌", color: C.red,    bg: "rgba(255,71,87,0.06)", label: "Failed"   },
};

export default function ProgressTracker({ job }) {
  const [elapsed, setElapsed] = useState(0);
  const steps = job?.steps || [];
  const doneCount = steps.filter((s) => s.status === "done").length;
  const progress  = steps.length > 0 ? Math.round((doneCount / steps.length) * 100) : 0;

  // Elapsed timer
  useEffect(() => {
    if (!job || job.status === "done" || job.status === "error") return;
    const t = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(t);
  }, [job?.status]);

  const formatTime = (s) => `${Math.floor(s / 60).toString().padStart(2, "0")}:${(s % 60).toString().padStart(2, "0")}`;

  return (
    <div style={{ width: "100%", maxWidth: "520px" }}>

      {/* Header */}
      <div style={{ textAlign: "center", marginBottom: "32px" }}>
        <div style={{
          width: "64px", height: "64px", borderRadius: "18px",
          background: C.accent, display: "flex", alignItems: "center",
          justifyContent: "center", margin: "0 auto 16px", fontSize: "28px",
        }}>
          🤖
        </div>
        <h2 style={{ fontFamily: "'DM Serif Display',serif", fontSize: "28px", color: C.ink, marginBottom: "6px" }}>
          Analyzing your data…
        </h2>
        <p style={{ fontSize: "15px", color: C.ink3 }}>
          {job?.filename || "Processing file"}
        </p>
      </div>

      {/* Progress bar */}
      <div style={{ marginBottom: "24px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
          <span style={{ fontSize: "13px", color: C.ink3 }}>
            {doneCount} of {steps.length} steps complete
          </span>
          <span style={{ fontSize: "13px", fontWeight: "600", color: C.accent }}>
            {progress}%
          </span>
        </div>
        <div style={{
          background: C.border, borderRadius: "999px",
          height: "6px", overflow: "hidden",
        }}>
          <div style={{
            height: "100%", borderRadius: "999px",
            background: `linear-gradient(90deg, ${C.accent}, #6c63ff)`,
            width: `${progress}%`,
            transition: "width 0.6s ease",
          }} />
        </div>
      </div>

      {/* Steps list */}
      <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
        {steps.map((step) => {
          const cfg = STATUS_CONFIG[step.status] || STATUS_CONFIG.pending;
          return (
            <div key={step.id} style={{
              background: step.status === "running" ? cfg.bg : C.white,
              border: `1px solid ${step.status === "running" ? C.accent : C.border}`,
              borderRadius: "12px",
              padding: "14px 18px",
              display: "flex",
              alignItems: "center",
              gap: "14px",
              transition: "all 0.3s ease",
            }}>
              {/* Step number / icon */}
              <div style={{
                width: "32px", height: "32px", borderRadius: "50%",
                background: step.status === "pending" ? C.bg : cfg.bg,
                border: `1.5px solid ${step.status === "pending" ? C.border : cfg.color}`,
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: step.status === "pending" ? "13px" : "16px",
                color: cfg.color,
                fontWeight: "600",
                flexShrink: 0,
                transition: "all 0.3s",
              }}>
                {step.status === "pending" ? step.id : cfg.icon}
              </div>

              {/* Label */}
              <span style={{
                fontSize: "15px",
                fontWeight: step.status === "running" ? "600" : "400",
                color: step.status === "running" ? C.accent
                     : step.status === "done"    ? C.ink2
                     : step.status === "error"   ? C.red
                     : C.ink3,
                flex: 1,
              }}>
                {step.name}
              </span>

              {/* Status badge */}
              <span style={{
                fontSize: "12px",
                fontWeight: "500",
                color: cfg.color,
                padding: "3px 10px",
                borderRadius: "999px",
                background: cfg.bg || "transparent",
                border: `1px solid ${cfg.color}22`,
                whiteSpace: "nowrap",
              }}>
                {cfg.label}
              </span>
            </div>
          );
        })}
      </div>

      {/* Footer — timer + tip */}
      <div style={{
        marginTop: "24px",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        padding: "12px 16px",
        background: C.bg,
        borderRadius: "10px",
        border: `1px solid ${C.border}`,
      }}>
        <span style={{ fontSize: "13px", color: C.ink3 }}>
          ⏱ Elapsed: <strong style={{ color: C.ink }}>{formatTime(elapsed)}</strong>
        </span>
        <span style={{ fontSize: "13px", color: C.ink3 }}>
          ~10 sec total
        </span>
      </div>

      {/* Error state */}
      {job?.error && (
        <div style={{
          marginTop: "16px",
          padding: "14px 18px",
          background: "rgba(255,71,87,0.06)",
          border: `1px solid rgba(255,71,87,0.25)`,
          borderRadius: "10px",
          color: C.red,
          fontSize: "14px",
        }}>
          ⚠️ <strong>Error:</strong> {job.error}
        </div>
      )}
    </div>
  );
}