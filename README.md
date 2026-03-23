# DataMind 🤖📊
### AI Data Insights Analyst — *Analyst in a Box*

> **AI Hackathon Lucknow · February 21, 2026 · Use Case #5**  
> Auto-EDA + Insights Report Generator

Upload any CSV or XLSX file. DataMind automatically cleans your data, runs full exploratory analysis, detects outliers, identifies trends, generates charts, and produces a boardroom-ready PDF report — all in ~10 seconds. No code required.

---

## Demo Flow

\`\`\`
Upload CSV  →  Auto Clean  →  EDA + Stats  →  Outlier Detection  →  Trend Analysis  →  AI Narrative  →  PDF Report
\`\`\`

---

## Project Structure

\`\`\`
datamind/
│
├── 📄 README.md
│
├── 📁 backend/
│   ├── 📄 main.py                   # FastAPI server — all API endpoints
│   ├── 📄 requirements.txt          # Python dependencies
│   ├── 📄 .env.example              # Environment variables template
│   │
│   ├── 📁 agent/
│   │   ├── 📄 orchestrator.py       # LLM brain — writes narrative & insights
│   │   ├── 📄 tools.py              # Tool registry for the AI agent
│   │   └── 📄 report_writer.py      # Formats final report content
│   │
│   ├── 📁 pipeline/
│   │   ├── 📄 cleaner.py            # Data cleaning (missing values, duplicates)
│   │   ├── 📄 eda.py                # Summary stats + correlation matrix
│   │   ├── 📄 trends.py             # Trend & growth rate analysis
│   │   ├── 📄 outliers.py           # IQR + Z-score outlier detection
│   │   └── 📄 charts.py             # Auto chart generation (7 chart types)
│   │
│   ├── 📁 pdf/
│   │   └── 📄 renderer.py           # ReportLab PDF builder
│   │
│   ├── 📁 uploads/                  # Uploaded CSV files stored here
│   └── 📁 outputs/                  # Generated charts + PDF reports
│
└── 📁 frontend/
    ├── 📄 index.html
    ├── 📄 vite.config.js
    ├── 📄 package.json
    │
    └── 📁 src/
        ├── 📄 App.jsx               # Main app — routing between screens
        ├── 📄 main.jsx              # React entry point
        ├── 📄 api.js                # All API calls to backend
        │
        └── 📁 components/
            ├── 📄 UploadZone.jsx       # Drag & drop file upload UI
            ├── 📄 ProgressTracker.jsx  # Live pipeline step tracker
            └── 📄 ReportViewer.jsx     # Full dashboard with 6 tabs
\`\`\`

---

## Tech Stack

| Layer     | Technology                                              |
|-----------|---------------------------------------------------------|
| Backend   | Python 3.11+, FastAPI, Uvicorn                          |
| Data      | Pandas, NumPy, SciPy                                    |
| Charts    | Matplotlib, Seaborn                                     |
| PDF       | ReportLab                                               |
| AI / LLM  | Anthropic Claude 3.5 Sonnet (or OpenAI GPT-4o fallback) |
| Frontend  | React 18, Vite                                          |
| Styling   | CSS-in-JS (no external UI library)                      |

---

## Setup & Installation

### Prerequisites
- Python 3.10 or higher → [python.org](https://python.org)
- Node.js 18 or higher → [nodejs.org](https://nodejs.org)
- An Anthropic API key → [console.anthropic.com](https://console.anthropic.com)

---

### Step 1 — Clone / Extract the project

\`\`\`bash
# If using git
git clone https://github.com/yourname/datamind.git
cd datamind

# Or just extract the ZIP and open the folder
\`\`\`

---

### Step 2 — Backend setup

\`\`\`bash
cd backend

# Create virtual environment
python -m venv venv

# Activate it
# Windows:
venv\Scripts\activate
# Mac / Linux:
source venv/bin/activate

# Install all dependencies
pip install -r requirements.txt
\`\`\`

---

### Step 3 — Configure environment variables

\`\`\`bash
# Copy the template
copy .env.example .env        # Windows
cp .env.example .env          # Mac/Linux

# Open .env in any text editor and fill in your API key
\`\`\`

Your \`.env\` file should look like this:

\`\`\`env
ANTHROPIC_API_KEY=sk-ant-xxxxxxxxxxxxxxxxxxxx
LLM_PROVIDER=anthropic
LLM_MODEL=claude-3-5-sonnet-20241022
PORT=8000
MAX_FILE_SIZE_MB=100
\`\`\`

---

### Step 4 — Start the backend server

\`\`\`bash
# Make sure you are in the backend/ folder with venv activated
uvicorn main:app --reload --port 8000
\`\`\`

You should see:
\`\`\`
INFO:     Uvicorn running on http://127.0.0.1:8000
INFO:     Application startup complete.
\`\`\`

API docs available at: **http://localhost:8000/docs**

---

### Step 5 — Frontend setup (open a new terminal)

\`\`\`bash
cd datamind/frontend

npm install

npm run dev
\`\`\`

You should see:
\`\`\`
  VITE v5.x.x  ready in 300ms
  ➜  Local:   http://localhost:3000/
\`\`\`

---

### Step 6 — Open the app

Visit **http://localhost:3000** in your browser.  
Upload any CSV file and watch the magic happen! 🎉

---

## API Endpoints

| Method | Endpoint                  | Description                        |
|--------|---------------------------|------------------------------------|
| GET    | \`/\`                       | Health check                       |
| GET    | \`/health\`                 | Server status                      |
| POST   | \`/api/upload\`             | Upload CSV/XLSX → returns job_id   |
| GET    | \`/api/status/{job_id}\`    | Poll live pipeline progress        |
| GET    | \`/api/report/{job_id}\`    | Download generated PDF report      |
| GET    | \`/api/charts/{job_id}\`    | Get list of chart image URLs       |
| GET    | \`/api/insights/{job_id}\`  | Get structured insights JSON       |

---

## Charts Generated (Auto-decided by AI)

| Chart | When generated |
|-------|---------------|
| 📊 Distribution histograms    | Always — for all numeric columns        |
| 🔥 Correlation heatmap        | When 3+ numeric columns exist           |
| 📦 Box plots                  | Always — shows outlier spread           |
| 📈 Time series + moving avg   | When a date column is detected          |
| 🔵 Scatter plot               | For the most correlated column pair     |
| 🔲 Pair plot                  | When 3–5 numeric columns exist          |
| 📊 Categorical bar charts     | For top categorical columns             |

---

## Common Errors & Fixes

| Error | Fix |
|-------|-----|
| \`ModuleNotFoundError\`         | Run \`pip install -r requirements.txt\` with venv activated |
| \`ANTHROPIC_API_KEY not set\`   | Add your key to \`.env\` file |
| CORS error in browser          | Make sure backend is running on port 8000 |
| \`npm: command not found\`      | Install Node.js from nodejs.org |
| Port 8000 already in use       | Run \`uvicorn main:app --port 8001\` and update API URL in App.jsx |
| File upload fails              | Check file is .csv or .xlsx and under 100MB |

---

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| \`ANTHROPIC_API_KEY\` | — | **Required.** Your Anthropic API key |
| \`OPENAI_API_KEY\` | — | Optional fallback if using OpenAI |
| \`LLM_PROVIDER\` | \`anthropic\` | \`anthropic\` or \`openai\` |
| \`LLM_MODEL\` | \`claude-3-5-sonnet-20241022\` | Model to use |
| \`PORT\` | \`8000\` | Backend server port |
| \`MAX_FILE_SIZE_MB\` | \`100\` | Maximum upload file size |
| \`UPLOAD_DIR\` | \`uploads\` | Where uploaded files are saved |
| \`OUTPUT_DIR\` | \`outputs\` | Where reports and charts are saved |

---

## Built at

**AI Hackathon Lucknow · February 21, 2026**  
Use Case #5 — AI Data Insights Analyst  
*Auto-EDA + Insights Report Generator*

---

*Built with ❤️ and LLMs in 24 hours*