# FairGuard AI v2.0 - Bias Detection & Fairness Auditing Platform

**Ensuring Fairness and Detecting Bias in Automated Decisions**

FairGuard AI is a comprehensive bias detection and fairness auditing platform that helps organizations thoroughly inspect datasets and ML models for hidden unfairness or discrimination. It provides an easy way to measure, flag, and fix harmful bias before automated systems impact real people.

## Problem Statement

Computer programs now make life-changing decisions about who gets a job, a bank loan, or even medical care. If these programs learn from flawed or unfair historical data, they repeat and amplify those exact same discriminatory mistakes. FairGuard AI addresses this by providing transparent, accessible bias detection and actionable remediation guidance.

## Solution Overview

FairGuard AI provides a complete bias auditing pipeline:

- **10+ Fairness Metrics**: Demographic Parity, Disparate Impact (Four-Fifths Rule), Equalized Odds, Equal Opportunity, Predictive Parity, Treatment Equality, Theil Index, Chi-Square Test, Feature Importance, and Intersectional Bias
- **Proxy Bias Detection**: Identifies non-protected features that indirectly encode discrimination
- **ML Model Testing**: Train a Gradient Boosting model and evaluate its fairness across protected groups
- **Automated Debiasing**: Re-weighting (pre-processing) and Threshold Optimization (post-processing)
- **Real-World Datasets**: Pre-loaded Adult Income (UCI Census), COMPAS Recidivism (ProPublica), and German Credit datasets with documented bias
- **Dataset Health Assessment**: Data quality checks, sample size validation, and balance analysis
- **Correlation Heatmap**: Visual feature correlation analysis
- **Per-Group Confusion Matrices**: TP/FP/TN/FN breakdown by group
- **Interactive Visualizations**: Charts, gauges, and comparison views
- **Exportable Audit Reports**: Downloadable compliance documentation
- **Actionable Recommendations**: Severity-ranked (critical/high/medium/low) with specific remediation steps

## Real-World Datasets & Verified Results

| Dataset | Source | Rows | Bias Found |
|---------|--------|------|------------|
| **Adult Income** | UCI Census (1994) | 9,810 | Gender (Male: 30.6% vs Female: 11.7% earn >$50K), Race (White: 26.1% vs Other: 7.1%) |
| **COMPAS Recidivism** | ProPublica (2016) | 3,972 | Race (African-American: 51% vs Caucasian: 39.2% recidivism flag), decile_score is proxy for race |
| **German Credit** | UCI Statlog | 1,000 | Gender (Male: 70% vs Female: 30% approval), Age bias |

## Architecture

```
fairguard/
├── backend/
│   ├── main.py                # FastAPI server (15 REST endpoints)
│   ├── bias_engine.py         # Core bias detection engine (600+ lines)
│   ├── requirements.txt
│   └── sample_data/
│       ├── adult_income.csv       # UCI Adult Census (real)
│       ├── compas_recidivism.csv  # ProPublica COMPAS (real)
│       ├── german_credit.csv      # German Credit Risk (real)
│       ├── hiring_data.csv        # Synthetic
│       └── loan_data.csv          # Synthetic
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   └── components/
│   │       ├── Header.jsx         # Step indicator navigation
│   │       ├── Landing.jsx        # Hero + dataset selection
│   │       ├── DataExplorer.jsx   # Data preview + audit config
│   │       ├── Dashboard.jsx      # 7-tab results dashboard
│   │       └── ScoreGauge.jsx     # Animated fairness gauge
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
└── README.md
```

**Tech Stack:**
- **Frontend**: React 19 + Vite + Tailwind CSS v4 + Recharts + Lucide Icons
- **Backend**: Python FastAPI + pandas + scikit-learn + scipy
- **ML**: Gradient Boosting + Random Forest for model testing and feature importance
- **Metrics Engine**: Custom implementation — no external fairness libraries required

## Quick Start

### Prerequisites
- Python 3.10+
- Node.js 18+

### Installation

```bash
git clone <repo-url>
cd fairguard

# Backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r backend/requirements.txt

# Frontend
cd frontend
npm install
npm run build
cd ..
```

### Running (Production)

```bash
source .venv/bin/activate
cd backend
python -m uvicorn main:app --host 0.0.0.0 --port 8000
```

Open http://localhost:8000

### Development Mode

```bash
# Terminal 1: Backend
source .venv/bin/activate && cd backend
python -m uvicorn main:app --reload --port 8000

# Terminal 2: Frontend
cd frontend && npm run dev
```

Open http://localhost:5173

## Fairness Metrics

| Metric | Description | Threshold |
|--------|-------------|-----------|
| **Demographic Parity** | Equal positive outcome rates across groups | >= 0.8 |
| **Disparate Impact** | Four-fifths rule (EEOC employment law) | >= 0.8 |
| **Equalized Odds** | Equal TPR and FPR across groups | >= 0.8 |
| **Equal Opportunity** | Equal true positive rates (qualified individuals) | >= 0.8 |
| **Predictive Parity** | Equal precision across groups | >= 0.8 |
| **Treatment Equality** | Equal FN/FP ratio across groups | >= 0.8 |
| **Theil Index** | Information-theoretic inequality measure | <= 0.15 |
| **Chi-Square Test** | Statistical independence test | p >= 0.05 |
| **Feature Importance** | Protected attribute influence on model | <= 15% |
| **Proxy Detection** | Features correlated with protected attributes | r <= 0.3 |
| **Intersectional Bias** | Compound bias across multiple attributes | Gap <= 0.15 |

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Health check |
| GET | `/api/samples` | List all datasets (with metadata) |
| GET | `/api/samples/{name}` | Load dataset + auto-detect attributes |
| POST | `/api/upload` | Upload CSV dataset |
| POST | `/api/audit/{id}` | Run full bias audit (10+ metrics) |
| POST | `/api/train/{id}` | Train ML model & test fairness |
| POST | `/api/debias/reweight/{id}` | Apply re-weighting debiasing |
| POST | `/api/debias/threshold/{id}` | Threshold optimization |
| GET | `/api/dataset/{id}/correlation` | Correlation matrix |
| GET | `/api/dataset/{id}/health` | Dataset health assessment |
| GET | `/api/dataset/{id}/distribution/{col}` | Column statistics |

## Impact

- **Legal Compliance**: Detects violations of the EEOC four-fifths rule used in employment discrimination law
- **Proactive Bias Prevention**: Catches and fixes bias before deployment, protecting real people
- **Evidence-Based**: Tested against real-world datasets with documented, peer-reviewed bias
- **Actionable Debiasing**: Not just detection — provides automated mitigation (re-weighting, threshold optimization)
- **Intersectional Justice**: Goes beyond single-attribute analysis to find compounded disparities
- **Proxy Awareness**: Identifies indirect discrimination through correlated features
- **Transparency**: Generates audit trails for regulatory compliance (EU AI Act, EEOC, ECOA)
- **Accessibility**: No ML expertise required — intuitive 3-step UI guides the audit process

## License

MIT
