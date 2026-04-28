from __future__ import annotations

import io
import json
import os

import numpy as np
import pandas as pd
from google import genai
from fastapi import FastAPI, File, UploadFile, HTTPException, Query, Body
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from bias_engine import (
    full_bias_audit, detect_protected_attributes,
    train_and_evaluate, reweight_data, threshold_optimization,
    correlation_matrix, dataset_health, proxy_detection,
)

from model_inspector import (
    audit_predictions, inspect_model, counterfactual_analysis,
    compare_models, per_group_explainability, load_model_from_bytes,
)


class NumpyEncoder(json.JSONEncoder):
    def default(self, obj):
        if isinstance(obj, (np.integer,)):
            return int(obj)
        if isinstance(obj, (np.floating,)):
            return float(obj)
        if isinstance(obj, (np.bool_,)):
            return bool(obj)
        if isinstance(obj, np.ndarray):
            return obj.tolist()
        return super().default(obj)


def _clean(data):
    text = json.dumps(data, cls=NumpyEncoder)
    text = text.replace('Infinity', '999').replace('NaN', 'null')
    return json.loads(text)


app = FastAPI(title="FairGuard AI", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

SAMPLE_DIR = os.path.join(os.path.dirname(__file__), "sample_data")

SAMPLE_META = {
    "adult_income": {
        "description": "UCI Adult Census Income dataset — predict whether income exceeds $50K/year. Known for gender and racial bias.",
        "source": "UCI ML Repository (1994 Census)",
        "suggested_target": "income_binary",
    },
    "compas_recidivism": {
        "description": "ProPublica COMPAS dataset — recidivism risk scores. Famously shown to have racial bias against African-Americans.",
        "source": "ProPublica (2016)",
        "suggested_target": "recidivism",
    },
    "german_credit": {
        "description": "German Credit Risk dataset — predict credit approval. Contains gender and age bias.",
        "source": "UCI ML Repository (Statlog)",
        "suggested_target": "credit_approved",
    },
    "hiring_data": {
        "description": "Synthetic hiring dataset with gender and racial bias in selection decisions.",
        "source": "FairGuard AI (Synthetic)",
        "suggested_target": "hired",
    },
    "loan_data": {
        "description": "Synthetic loan approval dataset with demographic disparities.",
        "source": "FairGuard AI (Synthetic)",
        "suggested_target": "approved",
    },
}

datasets: dict[str, pd.DataFrame] = {}


@app.get("/api/health")
def health():
    return {"status": "ok", "version": "2.0.0"}


@app.get("/api/samples")
def list_samples():
    samples = []
    for fname in sorted(os.listdir(SAMPLE_DIR)):
        if not fname.endswith(".csv"):
            continue
        df = pd.read_csv(os.path.join(SAMPLE_DIR, fname))
        dataset_id = fname.replace(".csv", "")
        meta = SAMPLE_META.get(dataset_id, {})
        samples.append({
            "name": fname,
            "display_name": fname.replace("_", " ").replace(".csv", "").title(),
            "rows": len(df),
            "columns": list(df.columns),
            "description": meta.get("description", ""),
            "source": meta.get("source", ""),
            "suggested_target": meta.get("suggested_target", ""),
            "is_real": dataset_id in ("adult_income", "compas_recidivism", "german_credit"),
        })
    return {"samples": samples}


@app.get("/api/samples/{name}")
def load_sample(name: str):
    path = os.path.join(SAMPLE_DIR, name)
    if not os.path.exists(path):
        raise HTTPException(404, "Sample not found")
    df = pd.read_csv(path)
    dataset_id = name.replace(".csv", "")
    datasets[dataset_id] = df
    meta = SAMPLE_META.get(dataset_id, {})
    return _clean({
        "id": dataset_id,
        "rows": len(df),
        "columns": list(df.columns),
        "dtypes": {col: str(dtype) for col, dtype in df.dtypes.items()},
        "preview": df.head(10).to_dict(orient="records"),
        "protected_attributes": detect_protected_attributes(df),
        "numeric_columns": list(df.select_dtypes(include=["number"]).columns),
        "categorical_columns": list(df.select_dtypes(include=["object"]).columns),
        "description": meta.get("description", ""),
        "source": meta.get("source", ""),
        "suggested_target": meta.get("suggested_target", ""),
    })


@app.post("/api/upload")
async def upload_dataset(file: UploadFile = File(...)):
    if not file.filename.endswith(".csv"):
        raise HTTPException(400, "Only CSV files are supported")

    contents = await file.read()
    df = pd.read_csv(io.BytesIO(contents))
    dataset_id = file.filename.replace(".csv", "").replace(" ", "_")
    datasets[dataset_id] = df

    return _clean({
        "id": dataset_id,
        "rows": len(df),
        "columns": list(df.columns),
        "dtypes": {col: str(dtype) for col, dtype in df.dtypes.items()},
        "preview": df.head(10).to_dict(orient="records"),
        "protected_attributes": detect_protected_attributes(df),
        "numeric_columns": list(df.select_dtypes(include=["number"]).columns),
        "categorical_columns": list(df.select_dtypes(include=["object"]).columns),
    })


@app.post("/api/audit/{dataset_id}")
def run_audit(dataset_id: str, target: str = Query(...), protected_attrs: list[str] | None = Query(None)):
    if dataset_id not in datasets:
        raise HTTPException(404, "Dataset not loaded")

    df = datasets[dataset_id]
    if target not in df.columns:
        raise HTTPException(400, f"Target column '{target}' not found")

    results = full_bias_audit(df, target, protected_attrs or None)
    return JSONResponse(content=_clean(results))


@app.post("/api/train/{dataset_id}")
def train_model(dataset_id: str, target: str = Query(...), protected_attrs: list[str] | None = Query(None)):
    if dataset_id not in datasets:
        raise HTTPException(404, "Dataset not loaded")

    df = datasets[dataset_id]
    if target not in df.columns:
        raise HTTPException(400, f"Target column '{target}' not found")

    attrs = protected_attrs or detect_protected_attributes(df)
    result = train_and_evaluate(df, target, attrs)
    return JSONResponse(content=_clean(result))


@app.post("/api/debias/reweight/{dataset_id}")
def debias_reweight(dataset_id: str, target: str = Query(...), attribute: str = Query(...)):
    if dataset_id not in datasets:
        raise HTTPException(404, "Dataset not loaded")

    df = datasets[dataset_id]
    result = reweight_data(df, attribute, target)
    return JSONResponse(content=_clean(result))


@app.post("/api/debias/threshold/{dataset_id}")
def debias_threshold(dataset_id: str, target: str = Query(...), attribute: str = Query(...),
                     protected_attrs: list[str] | None = Query(None)):
    if dataset_id not in datasets:
        raise HTTPException(404, "Dataset not loaded")

    df = datasets[dataset_id]
    attrs = protected_attrs or detect_protected_attributes(df)
    result = threshold_optimization(df, attribute, target, attrs)
    return JSONResponse(content=_clean(result))


@app.get("/api/dataset/{dataset_id}/correlation")
def get_correlation(dataset_id: str):
    if dataset_id not in datasets:
        raise HTTPException(404, "Dataset not loaded")
    result = correlation_matrix(datasets[dataset_id])
    return JSONResponse(content=_clean(result))


@app.get("/api/dataset/{dataset_id}/health")
def get_health(dataset_id: str, target: str = Query(...), protected_attrs: list[str] | None = Query(None)):
    if dataset_id not in datasets:
        raise HTTPException(404, "Dataset not loaded")
    df = datasets[dataset_id]
    attrs = protected_attrs or detect_protected_attributes(df)
    result = dataset_health(df, target, attrs)
    return JSONResponse(content=_clean(result))


@app.get("/api/dataset/{dataset_id}/distribution/{column}")
def column_distribution(dataset_id: str, column: str):
    if dataset_id not in datasets:
        raise HTTPException(404, "Dataset not loaded")

    df = datasets[dataset_id]
    if column not in df.columns:
        raise HTTPException(400, f"Column '{column}' not found")

    if df[column].dtype == "object":
        dist = df[column].value_counts().to_dict()
        return {"type": "categorical", "distribution": {str(k): int(v) for k, v in dist.items()}}
    else:
        return _clean({
            "type": "numeric",
            "stats": {
                "mean": round(float(df[column].mean()), 2),
                "median": round(float(df[column].median()), 2),
                "std": round(float(df[column].std()), 2),
                "min": round(float(df[column].min()), 2),
                "max": round(float(df[column].max()), 2),
            },
        })


@app.post("/api/gemini-insights")
def get_gemini_insights(data: dict = Body(...)):
    # Try to get the API key from the frontend payload first, fallback to environment variable
    api_key = data.get("gemini_api_key") or os.environ.get("GEMINI_API_KEY")

    if not api_key:
        return {"error": "Please provide a valid Gemini API Key to generate insights."}

    try:
        # Initialize the new SDK client with the provided key
        client = genai.Client(api_key=api_key)

        score = data.get("overall_fairness_score", "Unknown")
        bias_detected = data.get("bias_detected", "Unknown")

        prompt = f"""
        You are an expert AI fairness and compliance officer. Review the following algorithmic bias audit results.
        Provide a concise, 3-paragraph executive summary of the fairness risks, the most significant biases found across the protected attributes, and actionable mitigation strategies.
        Do not use excessive formatting. Make it sound professional and ready for a compliance report.

        Overall Fairness Score: {score}
        Bias Detected: {bias_detected}
        Raw Data Snippet: {str(data)[:2500]}
        """

        # Generate content using the new client syntax
        response = client.models.generate_content(
            model='gemini-2.5-flash-lite',
            contents=prompt,
        )
        return {"insights": response.text}
    except Exception as e:
        return {"error": f"Gemini API Error: {str(e)}"}


DIST_DIR = os.path.join(os.path.dirname(__file__), "..", "frontend", "dist")

# ---------------------------------------------------------------------------
# Model Inspection Endpoints
# ---------------------------------------------------------------------------

uploaded_models: dict[str, object] = {}


@app.post("/api/model/upload")
async def upload_model(file: UploadFile = File(...)):
    contents = await file.read()
    try:
        model = load_model_from_bytes(contents)
    except Exception as e:
        raise HTTPException(400, f"Could not load model: {e}")
    model_id = file.filename.replace(".", "_")
    uploaded_models[model_id] = model
    return {"id": model_id, "type": type(model).__name__, "message": "Model loaded successfully"}


@app.post("/api/model/inspect/{dataset_id}")
def model_inspect(dataset_id: str, target: str = Query(...),
                  protected_attrs: list[str] | None = Query(None),
                  model_id: str | None = Query(None)):
    if dataset_id not in datasets:
        raise HTTPException(404, "Dataset not loaded")
    df = datasets[dataset_id]
    attrs = protected_attrs or detect_protected_attributes(df)
    if model_id and model_id in uploaded_models:
        model = uploaded_models[model_id]
    else:
        from sklearn.ensemble import GradientBoostingClassifier
        model = GradientBoostingClassifier(n_estimators=100, max_depth=4, random_state=42)
    result = inspect_model(model, df, target, attrs)
    return JSONResponse(content=_clean(result))


@app.post("/api/model/audit-predictions/{dataset_id}")
def model_audit_predictions(dataset_id: str, actual_col: str = Query(...),
                            predicted_col: str = Query(...),
                            protected_attrs: list[str] | None = Query(None)):
    if dataset_id not in datasets:
        raise HTTPException(404, "Dataset not loaded")
    df = datasets[dataset_id]
    attrs = protected_attrs or detect_protected_attributes(df)
    result = audit_predictions(df, actual_col, predicted_col, attrs)
    return JSONResponse(content=_clean(result))


@app.post("/api/model/counterfactual/{dataset_id}")
def model_counterfactual(dataset_id: str, target: str = Query(...),
                         protected_attrs: list[str] | None = Query(None)):
    if dataset_id not in datasets:
        raise HTTPException(404, "Dataset not loaded")
    df = datasets[dataset_id]
    attrs = protected_attrs or detect_protected_attributes(df)
    result = counterfactual_analysis(df, target, attrs)
    return JSONResponse(content=_clean(result))


@app.post("/api/model/compare/{dataset_id}")
def model_compare(dataset_id: str, target: str = Query(...),
                  protected_attrs: list[str] | None = Query(None)):
    if dataset_id not in datasets:
        raise HTTPException(404, "Dataset not loaded")
    df = datasets[dataset_id]
    attrs = protected_attrs or detect_protected_attributes(df)
    result = compare_models(df, target, attrs)
    return JSONResponse(content=_clean(result))


@app.post("/api/model/explain/{dataset_id}")
def model_explain(dataset_id: str, target: str = Query(...),
                  protected_attrs: list[str] | None = Query(None)):
    if dataset_id not in datasets:
        raise HTTPException(404, "Dataset not loaded")
    df = datasets[dataset_id]
    attrs = protected_attrs or detect_protected_attributes(df)
    result = per_group_explainability(df, target, attrs)
    return JSONResponse(content=_clean(result))
if os.path.isdir(DIST_DIR):
    app.mount("/", StaticFiles(directory=DIST_DIR, html=True), name="static")
