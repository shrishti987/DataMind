import os, json
from dotenv import load_dotenv
load_dotenv()
PROVIDER = os.getenv("LLM_PROVIDER", "mock").lower()
MODEL = os.getenv("LLM_MODEL", "claude-3-5-sonnet-20241022")

async def run_analysis_pipeline(analysis_bundle: dict) -> dict:
    if PROVIDER == "mock":
        return {
            "executive_summary": "This dataset has been successfully analyzed by DataMind. Key patterns and trends have been identified across all numeric and categorical columns.",
            "key_insights": [
                {"title": "Data Quality", "description": "The dataset was successfully cleaned with no major issues found."},
                {"title": "Distribution Patterns", "description": "Numeric columns show varied distributions worth investigating further."},
                {"title": "Strong Correlations", "description": "Several column pairs show meaningful correlations."},
                {"title": "Outlier Detection", "description": "Some outliers were detected that may require attention."},
                {"title": "Trend Analysis", "description": "Trend analysis completed across all numeric columns."},
            ],
            "recommendations": [
                "Investigate outliers in flagged columns.",
                "Explore correlations for predictive modeling.",
                "Monitor trends over time for business decisions.",
            ],
            "data_quality_note": "Data was cleaned and validated successfully.",
            "chart_descriptions": {
                "distribution": "Shows value spread across numeric columns.",
                "correlation": "Heatmap showing relationships between variables.",
                "outliers": "Box plots highlighting anomalous values.",
                "trends": "Time-based patterns identified in the data.",
            }
        }
    prompt = _build_prompt(analysis_bundle)
    if PROVIDER == "anthropic":
        raw = await _call_anthropic(prompt)
    else:
        raw = await _call_openai(prompt)
    return _parse_narrative(raw)

def _build_prompt(bundle):
    return "Analyze this dataset and return JSON insights."

async def _call_anthropic(prompt):
    import anthropic
    client = anthropic.AsyncAnthropic(api_key=os.getenv("ANTHROPIC_API_KEY"))
    msg = await client.messages.create(model=MODEL, max_tokens=2048, messages=[{"role":"user","content":prompt}])
    return msg.content[0].text

async def _call_openai(prompt):
    from openai import AsyncOpenAI
    client = AsyncOpenAI(api_key=os.getenv("OPENAI_API_KEY"))
    r = await client.chat.completions.create(model="gpt-4o", messages=[{"role":"user","content":prompt}], max_tokens=2048)
    return r.choices[0].message.content

def _parse_narrative(raw):
    try:
        c = raw.strip()
        if c.startswith("```"):
            c = c.split("```")[1]
            if c.startswith("json"): c = c[4:]
        return json.loads(c.strip())
    except:
        return {"executive_summary": raw[:500], "key_insights": [], "recommendations": [], "data_quality_note": "", "chart_descriptions": {}}
