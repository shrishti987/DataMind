import os, uuid, shutil, asyncio
from pathlib import Path
from fastapi import FastAPI, UploadFile, File, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from dotenv import load_dotenv
import json

load_dotenv()

from agent.orchestrator import run_analysis_pipeline
from pipeline.cleaner import clean_dataframe
from pipeline.eda import compute_eda
from pipeline.trends import compute_trends
from pipeline.outliers import detect_outliers
from pipeline.charts import generate_charts
from pdf_gen.renderer import build_pdf
import pandas as pd

app = FastAPI(title="DataMind API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

UPLOAD_DIR = Path(os.getenv("UPLOAD_DIR", "uploads"))
OUTPUT_DIR = Path(os.getenv("OUTPUT_DIR", "outputs"))
UPLOAD_DIR.mkdir(exist_ok=True)
OUTPUT_DIR.mkdir(exist_ok=True)

# In-memory job status store (use Redis in production)
job_store: dict[str, dict] = {}


@app.get("/")
async def root():
    return {"message": "DataMind API is running 🚀"}


@app.get("/health")
async def health():
    return {"status": "ok"}


@app.post("/api/upload")
async def upload_csv(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...)
):
    """
    Upload a CSV or XLSX file.
    Returns a job_id to track progress via /api/status/{job_id}.
    """
    # Validate file type
    allowed = {".csv", ".xlsx", ".xls"}
    ext = Path(file.filename).suffix.lower()
    if ext not in allowed:
        raise HTTPException(400, f"Unsupported file type: {ext}. Use CSV or XLSX.")

    # Check file size
    max_bytes = int(os.getenv("MAX_FILE_SIZE_MB", 100)) * 1024 * 1024
    contents = await file.read()
    if len(contents) > max_bytes:
        raise HTTPException(413, "File too large. Max 100MB.")

    # Save file
    job_id = str(uuid.uuid4())
    file_path = UPLOAD_DIR / f"{job_id}{ext}"
    with open(file_path, "wb") as f:
        f.write(contents)

    # Init job
    job_store[job_id] = {
        "status": "queued",
        "step": 0,
        "steps": [
            {"id": 1, "name": "Data Cleaning & Validation", "status": "pending"},
            {"id": 2, "name": "Summary Statistics & EDA",   "status": "pending"},
            {"id": 3, "name": "Trend & Outlier Detection",  "status": "pending"},
            {"id": 4, "name": "Chart Generation",           "status": "pending"},
            {"id": 5, "name": "PDF Report Generation",      "status": "pending"},
        ],
        "filename": file.filename,
        "report_path": None,
        "error": None,
    }

    # Kick off background pipeline
    background_tasks.add_task(run_pipeline_job, job_id, file_path, ext)

    return {"job_id": job_id, "filename": file.filename}


@app.get("/api/status/{job_id}")
async def get_status(job_id: str):
    """Poll this endpoint to get live pipeline progress."""
    if job_id not in job_store:
        raise HTTPException(404, "Job not found")
    return job_store[job_id]


@app.get("/api/report/{job_id}")
async def download_report(job_id: str):
    """Download the generated PDF report."""
    if job_id not in job_store:
        raise HTTPException(404, "Job not found")
    job = job_store[job_id]
    if job["status"] != "done":
        raise HTTPException(400, "Report not ready yet")
    pdf_path = Path(job["report_path"])
    if not pdf_path.exists():
        raise HTTPException(404, "Report file missing")
    return FileResponse(
        pdf_path,
        media_type="application/pdf",
        filename=f"datamind_report_{job_id[:8]}.pdf"
    )


@app.get("/api/charts/{job_id}")
async def get_charts(job_id: str):
    """Return list of generated chart image URLs."""
    if job_id not in job_store:
        raise HTTPException(404, "Job not found")
    chart_dir = OUTPUT_DIR / job_id / "charts"
    if not chart_dir.exists():
        return {"charts": []}
    charts = [f"/static/outputs/{job_id}/charts/{p.name}" for p in chart_dir.glob("*.png")]
    return {"charts": sorted(charts)}


@app.get("/api/insights/{job_id}")
async def get_insights(job_id: str):
    """Return structured insights JSON for the frontend dashboard."""
    if job_id not in job_store:
        raise HTTPException(404, "Job not found")
    insights_path = OUTPUT_DIR / job_id / "insights.json"
    if not insights_path.exists():
        raise HTTPException(404, "Insights not ready")
    with open(insights_path) as f:
        return json.load(f)


# Serve generated files statically
app.mount("/static/outputs", StaticFiles(directory=str(OUTPUT_DIR)), name="outputs")


# ─── Background pipeline ──────────────────────────────────────────────────────

async def run_pipeline_job(job_id: str, file_path: Path, ext: str):
    """Orchestrates the full analysis pipeline step by step."""
    job = job_store[job_id]
    job_output_dir = OUTPUT_DIR / job_id
    job_output_dir.mkdir(exist_ok=True)
    (job_output_dir / "charts").mkdir(exist_ok=True)

    try:
        job["status"] = "running"

        # Load dataframe
        df = pd.read_csv(file_path) if ext == ".csv" else pd.read_excel(file_path)

        # ── Step 1: Clean ──────────────────────────────────────────────────
        _set_step(job, 1, "running")
        clean_result = clean_dataframe(df)
        df = clean_result["df"]
        _set_step(job, 1, "done")

        # ── Step 2: EDA ────────────────────────────────────────────────────
        _set_step(job, 2, "running")
        eda_result = compute_eda(df)
        _set_step(job, 2, "done")

        # ── Step 3: Trends + Outliers ──────────────────────────────────────
        _set_step(job, 3, "running")
        trend_result   = compute_trends(df)
        outlier_result = detect_outliers(df)
        _set_step(job, 3, "done")

        # ── Step 4: Charts ─────────────────────────────────────────────────
        _set_step(job, 4, "running")
        chart_paths = generate_charts(df, eda_result, trend_result, job_output_dir / "charts")
        _set_step(job, 4, "done")

        # ── Step 5: LLM narrative + PDF ────────────────────────────────────
        _set_step(job, 5, "running")
        analysis_bundle = {
            "filename":   job["filename"],
            "clean_info": clean_result["info"],
            "eda":        eda_result,
            "trends":     trend_result,
            "outliers":   outlier_result,
        }
        narrative = await run_analysis_pipeline(analysis_bundle)

        # Save insights JSON for frontend
        insights = {**analysis_bundle, "narrative": narrative}
        with open(job_output_dir / "insights.json", "w") as f:
            # Remove non-serializable items before saving
            safe = {k: v for k, v in insights.items() if k != "eda"}
            safe["eda_summary"] = {
                col: {k: float(v) if hasattr(v, 'item') else v
                      for k, v in stats.items()}
                for col, stats in eda_result.get("numeric_summary", {}).items()
            }
            json.dump(safe, f, indent=2, default=str)

        pdf_path = build_pdf(
            job_id       = job_id,
            filename     = job["filename"],
            clean_info   = clean_result["info"],
            eda          = eda_result,
            trends       = trend_result,
            outliers     = outlier_result,
            narrative    = narrative,
            chart_paths  = chart_paths,
            output_dir   = job_output_dir,
        )
        _set_step(job, 5, "done")

        job["report_path"] = str(pdf_path)
        job["status"]      = "done"

    except Exception as e:
        job["status"] = "error"
        job["error"]  = str(e)
        # Mark current running step as failed
        for s in job["steps"]:
            if s["status"] == "running":
                s["status"] = "error"
        raise


def _set_step(job: dict, step_id: int, status: str):
    for s in job["steps"]:
        if s["id"] == step_id:
            s["status"] = status
    job["step"] = step_id