import { useState, useRef } from "react";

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

const ACCEPTED = [".csv", ".xlsx", ".xls"];
const MAX_MB   = 100;

export default function UploadZone({ onUpload, error, loading }) {
  const [dragging, setDragging]   = useState(false);
  const [selected, setSelected]   = useState(null); // { name, size }
  const [fileError, setFileError] = useState(null);
  const inputRef = useRef();

  // ── Validate & pass up ──────────────────────────────────────────────────
  function handleFile(file) {
    if (!file) return;
    setFileError(null);

    const ext  = "." + file.name.split(".").pop().toLowerCase();
    const size  = file.size / (1024 * 1024);

    if (!ACCEPTED.includes(ext)) {
      setFileError(`Unsupported file type "${ext}". Please upload a CSV or XLSX file.`);
      return;
    }
    if (size > MAX_MB) {
      setFileError(`File too large (${size.toFixed(1)} MB). Maximum allowed is ${MAX_MB} MB.`);
      return;
    }

    setSelected({ name: file.name, size: size.toFixed(2) });
    onUpload(file);
  }

  // ── Drag handlers ───────────────────────────────────────────────────────
  function onDragOver(e)  { e.preventDefault(); setDragging(true);  }
  function onDragLeave()  { setDragging(false); }
  function onDrop(e) {
    e.preventDefault();
    setDragging(false);
    handleFile(e.dataTransfer.files[0]);
  }

  const anyError = fileError || error;

  return (
    <div style={{ width: "100%", maxWidth: "600px", fontFamily: "'DM Sans',sans-serif" }}>

      {/* ── Hero text ───────────────────────────────────────────────── */}
      <div style={{ marginBottom: "32px" }}>
        <p style={{
          fontSize: "12px", fontWeight: "600",
          letterSpacing: ".12em", textTransform: "uppercase",
          color: C.accent, marginBottom: "10px",
        }}>
          AI Hackathon Lucknow · 2026
        </p>
        <h1 style={{
          fontFamily: "'DM Serif Display',serif",
          fontSize: "clamp(36px,6vw,60px)",
          lineHeight: 1.05, color: C.ink, marginBottom: "12px",
        }}>
          Your Analyst<br />
          <em style={{ color: C.accent }}>in a Box</em>
        </h1>
        <p style={{ fontSize: "18px", color: C.ink3, fontWeight: "300", lineHeight: 1.6 }}>
          Upload any CSV — get a full AI-powered insights<br />report in ~10 seconds. No code required.
        </p>
      </div>

      {/* ── Drop zone ───────────────────────────────────────────────── */}
      <div
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        onClick={() => !loading && inputRef.current.click()}
        style={{
          border: `2px dashed ${dragging ? C.accent : anyError ? C.red : C.border}`,
          borderRadius: "16px",
          padding: "48px 32px",
          textAlign: "center",
          cursor: loading ? "not-allowed" : "pointer",
          background: dragging
            ? "rgba(26,26,255,0.03)"
            : anyError
            ? "rgba(255,71,87,0.02)"
            : C.white,
          transition: "all .25s",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* Subtle shimmer when dragging */}
        {dragging && (
          <div style={{
            position: "absolute", inset: 0,
            background: "linear-gradient(135deg, rgba(26,26,255,0.04) 0%, transparent 60%)",
            pointerEvents: "none",
          }} />
        )}

        {/* Icon */}
        <div style={{
          width: "56px", height: "56px", borderRadius: "14px",
          background: anyError ? "rgba(255,71,87,0.08)" : "rgba(26,26,255,0.08)",
          display: "flex", alignItems: "center", justifyContent: "center",
          margin: "0 auto 16px", fontSize: "24px",
          transition: "background .2s",
        }}>
          {loading ? "⏳" : anyError ? "⚠️" : dragging ? "📂" : "📊"}
        </div>

        {/* Main text */}
        {loading && selected ? (
          <>
            <p style={{ fontWeight: "600", color: C.ink, marginBottom: "4px" }}>
              Uploading {selected.name}…
            </p>
            <p style={{ fontSize: "14px", color: C.ink3 }}>
              Please wait
            </p>
          </>
        ) : selected && !anyError ? (
          <>
            <p style={{ fontWeight: "600", color: C.green, marginBottom: "4px" }}>
              ✅ {selected.name}
            </p>
            <p style={{ fontSize: "14px", color: C.ink3 }}>
              {selected.size} MB · Starting analysis…
            </p>
          </>
        ) : (
          <>
            <p style={{ fontWeight: "600", fontSize: "16px", color: C.ink, marginBottom: "6px" }}>
              {dragging ? "Drop it here!" : "Drop your CSV or XLSX here"}
            </p>
            <p style={{ fontSize: "14px", color: C.ink3 }}>
              or <span style={{ color: C.accent, fontWeight: "500" }}>click to browse</span>
              &nbsp;· max {MAX_MB} MB
            </p>
          </>
        )}

        {/* Accepted formats */}
        <div style={{ display: "flex", gap: "6px", justifyContent: "center", marginTop: "16px" }}>
          {ACCEPTED.map((ext) => (
            <span key={ext} style={{
              fontSize: "11px", fontWeight: "600",
              padding: "3px 10px", borderRadius: "999px",
              background: "rgba(26,26,255,0.07)",
              color: C.accent, letterSpacing: ".04em",
            }}>
              {ext.toUpperCase()}
            </span>
          ))}
        </div>

        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED.join(",")}
          style={{ display: "none" }}
          onChange={(e) => e.target.files[0] && handleFile(e.target.files[0])}
        />
      </div>

      {/* ── Error message ────────────────────────────────────────────── */}
      {anyError && (
        <div style={{
          marginTop: "12px",
          padding: "12px 16px",
          background: "rgba(255,71,87,0.06)",
          border: `1px solid rgba(255,71,87,0.2)`,
          borderRadius: "10px",
          color: C.red,
          fontSize: "14px",
          display: "flex", gap: "8px", alignItems: "flex-start",
        }}>
          <span style={{ flexShrink: 0 }}>⚠️</span>
          <span>{anyError}</span>
        </div>
      )}

      {/* ── Feature pills ────────────────────────────────────────────── */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(4, 1fr)",
        gap: "10px", marginTop: "24px",
      }}>
        {[
          { icon: "🧹", label: "Auto Clean",   desc: "Missing values & duplicates" },
          { icon: "📈", label: "EDA",           desc: "Stats + correlations"        },
          { icon: "🔍", label: "Outliers",      desc: "IQR + Z-score detection"    },
          { icon: "📄", label: "PDF Report",    desc: "AI-written narrative"        },
        ].map(({ icon, label, desc }) => (
          <div key={label} style={{
            background: C.white,
            border: `1px solid ${C.border}`,
            borderRadius: "12px",
            padding: "14px 10px",
            textAlign: "center",
          }}>
            <div style={{ fontSize: "20px", marginBottom: "6px" }}>{icon}</div>
            <p style={{ fontSize: "12px", fontWeight: "600", color: C.ink2, marginBottom: "2px" }}>{label}</p>
            <p style={{ fontSize: "11px", color: C.ink3, lineHeight: 1.4 }}>{desc}</p>
          </div>
        ))}
      </div>

      {/* ── Sample datasets hint ─────────────────────────────────────── */}
      <p style={{
        marginTop: "20px", fontSize: "13px",
        color: C.ink3, textAlign: "center",
      }}>
        💡 Try with any sales, finance, HR, or survey CSV dataset
      </p>
    </div>
  );
}