/**
 * DataMind API Client
 * All backend communication lives here.
 * Import these functions in App.jsx or any component.
 */

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

// ── Helper ────────────────────────────────────────────────────────────────────
async function request(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, options);
  if (!res.ok) {
    let message = `Request failed: ${res.status}`;
    try {
      const err = await res.json();
      message = err.detail || err.message || message;
    } catch {}
    throw new Error(message);
  }
  return res;
}

// ── 1. Upload file ────────────────────────────────────────────────────────────
/**
 * Upload a CSV or XLSX file to start the analysis pipeline.
 * @param {File} file
 * @returns {Promise<{ job_id: string, filename: string }>}
 */
export async function uploadFile(file) {
  const form = new FormData();
  form.append("file", file);

  const res  = await request("/api/upload", { method: "POST", body: form });
  return res.json();
}

// ── 2. Poll job status ────────────────────────────────────────────────────────
/**
 * Get the current status and step progress of a running job.
 * Poll this every 1–2 seconds until status === "done" or "error".
 *
 * @param {string} jobId
 * @returns {Promise<{
 *   status: "queued"|"running"|"done"|"error",
 *   step: number,
 *   steps: Array<{ id: number, name: string, status: string }>,
 *   filename: string,
 *   report_path: string|null,
 *   error: string|null
 * }>}
 */
export async function getJobStatus(jobId) {
  const res = await request(`/api/status/${jobId}`);
  return res.json();
}

// ── 3. Get insights JSON ──────────────────────────────────────────────────────
/**
 * Fetch the full structured insights for a completed job.
 * Includes: narrative, eda_summary, outliers, trends, clean_info.
 *
 * @param {string} jobId
 * @returns {Promise<object>}
 */
export async function getInsights(jobId) {
  const res = await request(`/api/insights/${jobId}`);
  return res.json();
}

// ── 4. Get chart URLs ─────────────────────────────────────────────────────────
/**
 * Get the list of generated chart image URLs for a job.
 *
 * @param {string} jobId
 * @returns {Promise<{ charts: string[] }>}
 */
export async function getCharts(jobId) {
  const res = await request(`/api/charts/${jobId}`);
  return res.json();
}

// ── 5. Get PDF report URL ─────────────────────────────────────────────────────
/**
 * Returns the direct download URL for the PDF report.
 * Use this as an <a href> — it triggers a file download.
 *
 * @param {string} jobId
 * @returns {string}
 */
export function getReportUrl(jobId) {
  return `${BASE_URL}/api/report/${jobId}`;
}

// ── 6. Health check ───────────────────────────────────────────────────────────
/**
 * Ping the backend to check if it's running.
 * @returns {Promise<boolean>}
 */
export async function healthCheck() {
  try {
    await request("/health");
    return true;
  } catch {
    return false;
  }
}

// ── 7. Poll until done (convenience wrapper) ──────────────────────────────────
/**
 * Polls job status every `intervalMs` milliseconds until done or error.
 * Calls onProgress(job) on every tick.
 * Resolves with the final job object when done.
 * Rejects with an Error if the job fails.
 *
 * @param {string}   jobId
 * @param {function} onProgress  - called on every poll tick
 * @param {number}   intervalMs  - default 1500ms
 * @returns {Promise<object>}    - final job object
 */
export function pollUntilDone(jobId, onProgress, intervalMs = 1500) {
  return new Promise((resolve, reject) => {
    const timer = setInterval(async () => {
      try {
        const job = await getJobStatus(jobId);
        onProgress(job);

        if (job.status === "done") {
          clearInterval(timer);
          resolve(job);
        } else if (job.status === "error") {
          clearInterval(timer);
          reject(new Error(job.error || "Analysis pipeline failed"));
        }
      } catch (err) {
        clearInterval(timer);
        reject(err);
      }
    }, intervalMs);
  });
}

// ── 8. Full analysis flow (upload + poll + fetch results) ─────────────────────
/**
 * Complete end-to-end flow:
 * 1. Upload file
 * 2. Poll until done
 * 3. Fetch insights + charts in parallel
 * Returns everything needed to render the dashboard.
 *
 * @param {File}     file
 * @param {function} onProgress  - called on every poll tick with job object
 * @returns {Promise<{ job, insights, charts }>}
 */
export async function runFullAnalysis(file, onProgress) {
  // Step 1: Upload
  const { job_id, filename } = await uploadFile(file);

  // Step 2: Poll until done
  const finalJob = await pollUntilDone(job_id, onProgress);

  // Step 3: Fetch results in parallel
  const [insights, chartsData] = await Promise.all([
    getInsights(job_id),
    getCharts(job_id),
  ]);

  return {
    jobId:    job_id,
    job:      { ...finalJob, filename },
    insights,
    charts:   chartsData.charts || [],
  };
}