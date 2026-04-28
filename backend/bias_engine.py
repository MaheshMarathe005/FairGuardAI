from __future__ import annotations

import numpy as np
import pandas as pd
from scipy import stats
from typing import Any
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
from sklearn.preprocessing import LabelEncoder
from sklearn.model_selection import train_test_split
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score, f1_score,
    confusion_matrix, roc_auc_score,
)


# ---------------------------------------------------------------------------
# Utility helpers
# ---------------------------------------------------------------------------

def _to_native(obj):
    if isinstance(obj, (np.integer,)):
        return int(obj)
    if isinstance(obj, (np.floating,)):
        return float(obj)
    if isinstance(obj, (np.bool_,)):
        return bool(obj)
    if isinstance(obj, np.ndarray):
        return obj.tolist()
    return obj


def _round(v, n=4):
    return round(float(v), n)


def detect_protected_attributes(df: pd.DataFrame) -> list[str]:
    known = {
        "gender", "sex", "race", "ethnicity", "age", "religion",
        "disability", "marital_status", "nationality", "sexual_orientation",
        "age_cat",
    }
    candidates = []
    for col in df.columns:
        col_lower = col.lower().replace(" ", "_").replace("-", "_")
        if col_lower in known:
            candidates.append(col)
        elif df[col].dtype == "object" and df[col].nunique() <= 15:
            vals = set(df[col].str.lower())
            gender_terms = {"male", "female", "m", "f", "man", "woman", "non-binary"}
            race_terms = {
                "white", "black", "asian", "hispanic", "latino", "native",
                "caucasian", "african-american", "african american",
                "asian-pac-islander", "amer-indian-eskimo",
            }
            if vals & gender_terms:
                candidates.append(col)
            elif vals & race_terms:
                candidates.append(col)
    return candidates


def compute_group_rates(df: pd.DataFrame, attribute: str, target: str) -> dict[str, float]:
    rates = {}
    for group in df[attribute].unique():
        mask = df[attribute] == group
        group_df = df[mask]
        if len(group_df) > 0:
            rates[str(group)] = float(group_df[target].mean())
    return rates


# ---------------------------------------------------------------------------
# Core fairness metrics
# ---------------------------------------------------------------------------

def demographic_parity(df: pd.DataFrame, attribute: str, target: str) -> dict[str, Any]:
    rates = compute_group_rates(df, attribute, target)
    if not rates:
        return {"score": 1.0, "rates": {}, "bias_detected": False}
    max_rate = max(rates.values())
    min_rate = min(rates.values())
    ratio = min_rate / max_rate if max_rate > 0 else 1.0
    return {
        "metric": "Demographic Parity",
        "score": _round(ratio),
        "threshold": 0.8,
        "rates": {k: _round(v) for k, v in rates.items()},
        "bias_detected": ratio < 0.8,
        "description": "Measures whether positive outcomes are equally distributed across groups. Score < 0.8 indicates significant bias.",
    }


def disparate_impact(df: pd.DataFrame, attribute: str, target: str) -> dict[str, Any]:
    rates = compute_group_rates(df, attribute, target)
    if len(rates) < 2:
        return {"score": 1.0, "bias_detected": False}
    majority_group = max(rates, key=lambda k: df[df[attribute] == k].shape[0])
    majority_rate = rates[majority_group]
    impacts = {}
    for group, rate in rates.items():
        if group != majority_group and majority_rate > 0:
            impacts[group] = _round(rate / majority_rate)
    worst = min(impacts.values()) if impacts else 1.0
    return {
        "metric": "Disparate Impact (Four-Fifths Rule)",
        "score": _round(worst),
        "threshold": 0.8,
        "impacts": impacts,
        "majority_group": majority_group,
        "bias_detected": worst < 0.8,
        "description": "The four-fifths rule: if any group's selection rate is below 80% of the majority group's rate, adverse impact exists. Used in US employment law.",
    }


def equalized_odds(df: pd.DataFrame, attribute: str, target: str, prediction: str | None = None) -> dict[str, Any]:
    pred_col = prediction or target
    groups = df[attribute].unique()
    tpr_by_group = {}
    fpr_by_group = {}
    for group in groups:
        mask = df[attribute] == group
        group_df = df[mask]
        positives = group_df[group_df[target] == 1]
        negatives = group_df[group_df[target] == 0]
        tpr = float(positives[pred_col].mean()) if len(positives) > 0 else 0
        fpr = float(negatives[pred_col].mean()) if len(negatives) > 0 else 0
        tpr_by_group[str(group)] = _round(tpr)
        fpr_by_group[str(group)] = _round(fpr)
    tpr_diff = max(tpr_by_group.values()) - min(tpr_by_group.values()) if tpr_by_group else 0
    fpr_diff = max(fpr_by_group.values()) - min(fpr_by_group.values()) if fpr_by_group else 0
    score = 1.0 - max(tpr_diff, fpr_diff)
    return {
        "metric": "Equalized Odds",
        "score": _round(score),
        "threshold": 0.8,
        "true_positive_rates": tpr_by_group,
        "false_positive_rates": fpr_by_group,
        "bias_detected": score < 0.8,
        "description": "Checks if the model has similar true positive and false positive rates across groups. Ensures equal error rates.",
    }


def equal_opportunity(df: pd.DataFrame, attribute: str, target: str, prediction: str | None = None) -> dict[str, Any]:
    pred_col = prediction or target
    groups = df[attribute].unique()
    tpr_by_group = {}
    for group in groups:
        mask = df[attribute] == group
        positives = df[mask & (df[target] == 1)]
        tpr = float(positives[pred_col].mean()) if len(positives) > 0 else 0
        tpr_by_group[str(group)] = _round(tpr)
    tpr_diff = max(tpr_by_group.values()) - min(tpr_by_group.values()) if tpr_by_group else 0
    score = 1.0 - tpr_diff
    return {
        "metric": "Equal Opportunity",
        "score": _round(score),
        "threshold": 0.8,
        "true_positive_rates": tpr_by_group,
        "bias_detected": score < 0.8,
        "description": "Ensures qualified individuals have equal chance of positive outcome regardless of group. Focuses only on true positive rate equality.",
    }


def predictive_parity(df: pd.DataFrame, attribute: str, target: str, prediction: str | None = None) -> dict[str, Any]:
    pred_col = prediction or target
    groups = df[attribute].unique()
    ppv_by_group = {}
    for group in groups:
        mask = df[attribute] == group
        predicted_pos = df[mask & (df[pred_col] == 1)]
        ppv = float(predicted_pos[target].mean()) if len(predicted_pos) > 0 else 0
        ppv_by_group[str(group)] = _round(ppv)
    if not ppv_by_group:
        return {"metric": "Predictive Parity", "score": 1.0, "bias_detected": False}
    max_ppv = max(ppv_by_group.values())
    min_ppv = min(ppv_by_group.values())
    diff = max_ppv - min_ppv
    score = 1.0 - diff
    return {
        "metric": "Predictive Parity",
        "score": _round(score),
        "threshold": 0.8,
        "positive_predictive_values": ppv_by_group,
        "bias_detected": score < 0.8,
        "description": "Checks if the precision (positive predictive value) is equal across groups. Ensures predictions are equally reliable for all groups.",
    }


def treatment_equality(df: pd.DataFrame, attribute: str, target: str, prediction: str | None = None) -> dict[str, Any]:
    pred_col = prediction or target
    groups = df[attribute].unique()
    ratios = {}
    for group in groups:
        mask = df[attribute] == group
        group_df = df[mask]
        fn = int(((group_df[target] == 1) & (group_df[pred_col] == 0)).sum())
        fp = int(((group_df[target] == 0) & (group_df[pred_col] == 1)).sum())
        ratios[str(group)] = {"false_negatives": fn, "false_positives": fp, "ratio": _round(fn / fp) if fp > 0 else 999.0}
    valid_ratios = [r["ratio"] for r in ratios.values() if r["ratio"] < 999]
    if len(valid_ratios) < 2:
        return {"metric": "Treatment Equality", "score": 1.0, "bias_detected": False, "group_ratios": ratios}
    max_r = max(valid_ratios)
    min_r = min(valid_ratios)
    score = min_r / max_r if max_r > 0 else 1.0
    return {
        "metric": "Treatment Equality",
        "score": _round(score),
        "threshold": 0.8,
        "group_ratios": ratios,
        "bias_detected": score < 0.8,
        "description": "Compares the ratio of false negatives to false positives across groups. Ensures errors are distributed equally.",
    }


def theil_index(df: pd.DataFrame, target: str) -> dict[str, Any]:
    y = df[target].values.astype(float)
    mu = y.mean()
    if mu == 0:
        return {"metric": "Theil Index", "value": 0, "bias_detected": False}
    n = len(y)
    t = 0
    for yi in y:
        if yi > 0:
            t += (yi / mu) * np.log(yi / mu)
    t /= n
    return {
        "metric": "Theil Index",
        "value": _round(t),
        "threshold": 0.15,
        "bias_detected": t > 0.15,
        "description": "Information-theoretic measure of inequality in outcomes. Higher values indicate greater inequality. Values > 0.15 suggest significant disparity.",
    }


def statistical_parity_test(df: pd.DataFrame, attribute: str, target: str) -> dict[str, Any]:
    contingency = pd.crosstab(df[attribute], df[target])
    if contingency.shape[0] < 2 or contingency.shape[1] < 2:
        return {"metric": "Chi-Square Independence Test", "p_value": 1.0, "bias_detected": False}
    chi2, p_value, dof, _ = stats.chi2_contingency(contingency)
    return {
        "metric": "Chi-Square Independence Test",
        "chi2_statistic": _round(chi2),
        "p_value": _round(p_value, 6),
        "degrees_of_freedom": int(dof),
        "bias_detected": p_value < 0.05,
        "description": "Tests whether the outcome is statistically independent of the protected attribute. p < 0.05 suggests significant association.",
    }


# ---------------------------------------------------------------------------
# Feature & Proxy Analysis
# ---------------------------------------------------------------------------

def feature_importance_bias(df: pd.DataFrame, target: str, protected_attrs: list[str]) -> dict[str, Any]:
    df_encoded = df.copy()
    label_encoders = {}
    for col in df_encoded.select_dtypes(include=["object"]).columns:
        le = LabelEncoder()
        df_encoded[col] = le.fit_transform(df_encoded[col].astype(str))
        label_encoders[col] = le

    features = [c for c in df_encoded.columns if c != target]
    X = df_encoded[features].fillna(0)
    y = df_encoded[target]

    rf = RandomForestClassifier(n_estimators=100, random_state=42, max_depth=5)
    rf.fit(X, y)

    importances = dict(zip(features, rf.feature_importances_))
    importances = {k: _round(v) for k, v in sorted(importances.items(), key=lambda x: -x[1])}
    protected_importance = {k: v for k, v in importances.items() if k in protected_attrs}
    total_protected = sum(protected_importance.values())

    return {
        "metric": "Feature Importance Analysis",
        "all_importances": importances,
        "protected_importances": protected_importance,
        "total_protected_influence": _round(total_protected),
        "bias_detected": total_protected > 0.15,
        "description": "Measures how much protected attributes influence the model's decisions. High influence (>15%) suggests the model relies on sensitive features.",
    }


def proxy_detection(df: pd.DataFrame, target: str, protected_attrs: list[str]) -> dict[str, Any]:
    df_encoded = df.copy()
    for col in df_encoded.select_dtypes(include=["object"]).columns:
        le = LabelEncoder()
        df_encoded[col] = le.fit_transform(df_encoded[col].astype(str))

    non_protected = [c for c in df_encoded.columns if c != target and c not in protected_attrs]
    proxies = []
    for feat in non_protected:
        for attr in protected_attrs:
            try:
                corr = abs(df_encoded[feat].corr(df_encoded[attr]))
                if corr > 0.3:
                    proxies.append({
                        "feature": feat,
                        "protected_attribute": attr,
                        "correlation": _round(corr),
                        "risk": "high" if corr > 0.6 else "medium",
                    })
            except Exception:
                pass

    proxies.sort(key=lambda x: -x["correlation"])
    return {
        "metric": "Proxy Bias Detection",
        "proxies": proxies,
        "proxy_count": len(proxies),
        "bias_detected": len(proxies) > 0,
        "description": "Identifies non-protected features that are highly correlated with protected attributes. These proxies can encode bias indirectly.",
    }


def correlation_matrix(df: pd.DataFrame) -> dict[str, Any]:
    df_encoded = df.copy()
    for col in df_encoded.select_dtypes(include=["object"]).columns:
        le = LabelEncoder()
        df_encoded[col] = le.fit_transform(df_encoded[col].astype(str))

    corr = df_encoded.corr()
    columns = list(corr.columns)
    matrix = []
    for i, row_name in enumerate(columns):
        for j, col_name in enumerate(columns):
            matrix.append({
                "x": col_name,
                "y": row_name,
                "value": _round(corr.iloc[i, j]),
            })
    return {"columns": columns, "matrix": matrix}


# ---------------------------------------------------------------------------
# Intersectional analysis
# ---------------------------------------------------------------------------

def intersectional_bias(df: pd.DataFrame, attrs: list[str], target: str) -> dict[str, Any]:
    if len(attrs) < 2:
        return {"metric": "Intersectional Bias", "bias_detected": False, "groups": {}}

    a, b = attrs[0], attrs[1]
    df = df.copy()
    df["_intersect"] = df[a].astype(str) + " + " + df[b].astype(str)

    group_data = []
    for group in df["_intersect"].unique():
        mask = df["_intersect"] == group
        cnt = int(mask.sum())
        if cnt < 5:
            continue
        rate = float(df[mask][target].mean())
        group_data.append({"group": group, "rate": _round(rate), "count": cnt})

    group_data.sort(key=lambda x: x["rate"])
    rates = {g["group"]: g["rate"] for g in group_data}

    if not rates:
        return {"metric": "Intersectional Bias", "bias_detected": False, "groups": {}}

    max_rate = max(rates.values())
    min_rate = min(rates.values())
    gap = max_rate - min_rate
    worst_group = min(rates, key=rates.get)
    best_group = max(rates, key=rates.get)

    return {
        "metric": "Intersectional Bias",
        "score": _round(1.0 - gap),
        "groups": rates,
        "group_details": group_data,
        "most_disadvantaged": worst_group,
        "most_advantaged": best_group,
        "gap": _round(gap),
        "bias_detected": gap > 0.15,
        "description": "Examines outcomes at the intersection of multiple attributes to find compounded disparities not visible in single-attribute analysis.",
    }


# ---------------------------------------------------------------------------
# Group confusion matrices
# ---------------------------------------------------------------------------

def group_confusion_matrices(df: pd.DataFrame, attribute: str, target: str, prediction: str | None = None) -> dict[str, Any]:
    pred_col = prediction or target
    groups = df[attribute].unique()
    matrices = {}
    for group in groups:
        mask = df[attribute] == group
        group_df = df[mask]
        tp = int(((group_df[target] == 1) & (group_df[pred_col] == 1)).sum())
        fp = int(((group_df[target] == 0) & (group_df[pred_col] == 1)).sum())
        tn = int(((group_df[target] == 0) & (group_df[pred_col] == 0)).sum())
        fn = int(((group_df[target] == 1) & (group_df[pred_col] == 0)).sum())
        total = tp + fp + tn + fn
        matrices[str(group)] = {
            "tp": tp, "fp": fp, "tn": tn, "fn": fn,
            "total": total,
            "accuracy": _round((tp + tn) / total) if total > 0 else 0,
            "precision": _round(tp / (tp + fp)) if (tp + fp) > 0 else 0,
            "recall": _round(tp / (tp + fn)) if (tp + fn) > 0 else 0,
        }
    return {"attribute": attribute, "matrices": matrices}


# ---------------------------------------------------------------------------
# Dataset health assessment
# ---------------------------------------------------------------------------

def dataset_health(df: pd.DataFrame, target: str, protected_attrs: list[str]) -> dict[str, Any]:
    issues = []
    score = 100

    total = len(df)
    missing_pct = (df.isnull().sum().sum() / (total * len(df.columns))) * 100
    if missing_pct > 5:
        issues.append({"type": "warning", "message": f"High missing data: {missing_pct:.1f}% of cells"})
        score -= 10

    target_dist = df[target].value_counts(normalize=True)
    minority_pct = target_dist.min() * 100
    if minority_pct < 20:
        issues.append({"type": "warning", "message": f"Imbalanced target: minority class is {minority_pct:.1f}%"})
        score -= 10

    for attr in protected_attrs:
        if attr not in df.columns:
            continue
        group_counts = df[attr].value_counts()
        min_group_size = group_counts.min()
        min_group_name = group_counts.idxmin()
        if min_group_size < 30:
            issues.append({
                "type": "critical",
                "message": f"Small sample: '{min_group_name}' in '{attr}' has only {min_group_size} samples",
            })
            score -= 15
        if min_group_size / total < 0.05:
            issues.append({
                "type": "warning",
                "message": f"Underrepresented: '{min_group_name}' is {min_group_size/total*100:.1f}% of data",
            })
            score -= 5

    for attr in protected_attrs:
        if attr not in df.columns:
            continue
        n_unique = df[attr].nunique()
        if n_unique > 20:
            issues.append({
                "type": "info",
                "message": f"'{attr}' has {n_unique} unique values — consider grouping for meaningful analysis",
            })

    dups = df.duplicated().sum()
    if dups > total * 0.05:
        issues.append({"type": "warning", "message": f"{dups} duplicate rows ({dups/total*100:.1f}%)"})
        score -= 5

    score = max(0, min(100, score))
    return {
        "health_score": score,
        "total_rows": total,
        "total_columns": len(df.columns),
        "missing_cells": int(df.isnull().sum().sum()),
        "missing_percentage": _round(missing_pct, 2),
        "duplicate_rows": int(dups),
        "target_distribution": {str(k): int(v) for k, v in df[target].value_counts().items()},
        "target_balance": _round(minority_pct / 50, 2),
        "group_sizes": {
            attr: {str(k): int(v) for k, v in df[attr].value_counts().items()}
            for attr in protected_attrs if attr in df.columns
        },
        "issues": issues,
    }


# ---------------------------------------------------------------------------
# Model training & fairness testing
# ---------------------------------------------------------------------------

def train_and_evaluate(df: pd.DataFrame, target: str, protected_attrs: list[str],
                       test_size: float = 0.3) -> dict[str, Any]:
    df_encoded = df.copy()
    encoders = {}
    for col in df_encoded.select_dtypes(include=["object"]).columns:
        le = LabelEncoder()
        df_encoded[col] = le.fit_transform(df_encoded[col].astype(str))
        encoders[col] = le

    features = [c for c in df_encoded.columns if c != target]
    X = df_encoded[features].fillna(0)
    y = df_encoded[target]

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=test_size, random_state=42, stratify=y)

    model = GradientBoostingClassifier(n_estimators=100, max_depth=4, random_state=42)
    model.fit(X_train, y_train)
    y_pred = model.predict(X_test)
    y_prob = model.predict_proba(X_test)[:, 1]

    test_df = X_test.copy()
    test_df[target] = y_test.values
    test_df["prediction"] = y_pred

    for col, le in encoders.items():
        if col in test_df.columns:
            test_df[col] = le.inverse_transform(test_df[col])

    overall_metrics = {
        "accuracy": _round(accuracy_score(y_test, y_pred)),
        "precision": _round(precision_score(y_test, y_pred, zero_division=0)),
        "recall": _round(recall_score(y_test, y_pred, zero_division=0)),
        "f1": _round(f1_score(y_test, y_pred, zero_division=0)),
        "auc_roc": _round(roc_auc_score(y_test, y_prob)),
    }

    fairness_by_attr = {}
    for attr in protected_attrs:
        if attr not in test_df.columns:
            continue
        fairness_by_attr[attr] = {
            "demographic_parity": demographic_parity(test_df, attr, "prediction"),
            "equalized_odds": equalized_odds(test_df, attr, target, "prediction"),
            "equal_opportunity": equal_opportunity(test_df, attr, target, "prediction"),
            "predictive_parity": predictive_parity(test_df, attr, target, "prediction"),
            "confusion_matrices": group_confusion_matrices(test_df, attr, target, "prediction"),
        }

    importances = dict(zip(features, model.feature_importances_))
    importances = {k: _round(v) for k, v in sorted(importances.items(), key=lambda x: -x[1])}

    return {
        "model_type": "GradientBoosting",
        "test_size": test_size,
        "test_samples": len(X_test),
        "overall_metrics": overall_metrics,
        "feature_importances": importances,
        "fairness_by_attribute": fairness_by_attr,
        "predictions_summary": {
            "total": len(y_pred),
            "predicted_positive": int(y_pred.sum()),
            "predicted_negative": int((y_pred == 0).sum()),
            "actual_positive": int(y_test.sum()),
            "actual_negative": int((y_test == 0).sum()),
        },
    }


# ---------------------------------------------------------------------------
# Debiasing techniques
# ---------------------------------------------------------------------------

def reweight_data(df: pd.DataFrame, attribute: str, target: str) -> dict[str, Any]:
    groups = df[attribute].unique()
    n = len(df)
    weights = np.ones(n)

    overall_positive_rate = df[target].mean()
    for group in groups:
        mask = df[attribute] == group
        group_size = mask.sum()
        group_positive_rate = df[mask][target].mean()
        group_weight = group_size / n

        for val in [0, 1]:
            condition = mask & (df[target] == val)
            expected = group_weight * (val * overall_positive_rate + (1 - val) * (1 - overall_positive_rate))
            observed = condition.sum() / n
            if observed > 0:
                weights[condition] = expected / observed

    original_rates = compute_group_rates(df, attribute, target)
    weighted_rates = {}
    for group in groups:
        mask = df[attribute] == group
        w = weights[mask]
        y = df[mask][target].values
        weighted_rates[str(group)] = _round(np.average(y, weights=w))

    return {
        "technique": "Re-weighting",
        "description": "Assigns sample weights to balance positive outcome rates across groups without modifying data.",
        "original_rates": {str(k): _round(v) for k, v in original_rates.items()},
        "reweighted_rates": weighted_rates,
        "weights_summary": {
            "min": _round(float(weights.min())),
            "max": _round(float(weights.max())),
            "mean": _round(float(weights.mean())),
        },
    }


def threshold_optimization(df: pd.DataFrame, attribute: str, target: str,
                           protected_attrs: list[str]) -> dict[str, Any]:
    df_encoded = df.copy()
    encoders = {}
    for col in df_encoded.select_dtypes(include=["object"]).columns:
        le = LabelEncoder()
        df_encoded[col] = le.fit_transform(df_encoded[col].astype(str))
        encoders[col] = le

    features = [c for c in df_encoded.columns if c != target]
    X = df_encoded[features].fillna(0)
    y = df_encoded[target]

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.3, random_state=42, stratify=y)

    model = GradientBoostingClassifier(n_estimators=100, max_depth=4, random_state=42)
    model.fit(X_train, y_train)
    y_prob = model.predict_proba(X_test)[:, 1]

    test_df = X_test.copy()
    test_df[target] = y_test.values
    test_df["prob"] = y_prob
    for col, le in encoders.items():
        if col in test_df.columns:
            test_df[col] = le.inverse_transform(test_df[col])

    thresholds = np.arange(0.1, 0.91, 0.05)
    results = []
    for t in thresholds:
        preds = (y_prob >= t).astype(int)
        acc = accuracy_score(y_test, preds)

        rates = {}
        for group in test_df[attribute].unique():
            mask = test_df[attribute] == group
            rates[str(group)] = _round(float(preds[mask].mean()))

        rate_vals = list(rates.values())
        dp_ratio = min(rate_vals) / max(rate_vals) if max(rate_vals) > 0 else 1.0

        results.append({
            "threshold": _round(float(t), 2),
            "accuracy": _round(acc),
            "demographic_parity": _round(dp_ratio),
            "group_rates": rates,
        })

    best = max(results, key=lambda r: r["demographic_parity"] * 0.6 + r["accuracy"] * 0.4)

    return {
        "technique": "Threshold Optimization",
        "description": "Finds the optimal decision threshold that balances accuracy and fairness across groups.",
        "default_threshold": 0.5,
        "optimal_threshold": best["threshold"],
        "threshold_analysis": results,
        "improvement": {
            "accuracy_at_default": next(r["accuracy"] for r in results if r["threshold"] == 0.5),
            "accuracy_at_optimal": best["accuracy"],
            "fairness_at_default": next(r["demographic_parity"] for r in results if r["threshold"] == 0.5),
            "fairness_at_optimal": best["demographic_parity"],
        },
    }


# ---------------------------------------------------------------------------
# Recommendations engine
# ---------------------------------------------------------------------------

def generate_recommendations(results: dict[str, Any]) -> list[dict[str, str]]:
    recs = []

    for attr, metrics in results.get("attribute_analysis", {}).items():
        dp = metrics.get("demographic_parity", {})
        if dp.get("bias_detected"):
            rates = dp.get("rates", {})
            worst = min(rates, key=rates.get) if rates else "unknown"
            recs.append({
                "severity": "high",
                "title": f"Demographic disparity in '{attr}'",
                "detail": f"Group '{worst}' has significantly lower positive outcome rate ({rates.get(worst, 'N/A')}) compared to other groups.",
                "action": "Apply re-weighting or re-sampling to balance outcome rates. Consider collecting more representative data. Use the Debiasing tab for automated mitigation.",
            })

        di = metrics.get("disparate_impact", {})
        if di.get("bias_detected"):
            recs.append({
                "severity": "critical",
                "title": f"Disparate impact violation for '{attr}'",
                "detail": f"Fails the four-fifths rule (score: {di.get('score', 'N/A')}). This may violate employment discrimination law (EEOC guidelines).",
                "action": "Immediately review selection criteria. Remove or reduce weight of features correlated with the protected attribute. Use threshold optimization to find a fairer decision boundary.",
            })

        chi = metrics.get("statistical_test", {})
        if chi.get("bias_detected"):
            recs.append({
                "severity": "medium",
                "title": f"Statistically significant association with '{attr}'",
                "detail": f"Chi-square test p-value: {chi.get('p_value', 'N/A')}. Outcome is not independent of this attribute.",
                "action": "Investigate causal pathways. Check proxy detection results — the attribute may be encoded through correlated features.",
            })

        pp = metrics.get("predictive_parity", {})
        if pp.get("bias_detected"):
            recs.append({
                "severity": "medium",
                "title": f"Predictive parity violation for '{attr}'",
                "detail": f"Precision differs significantly across groups (score: {pp.get('score', 'N/A')}).",
                "action": "The model is not equally reliable across groups. Consider calibration or separate evaluation thresholds.",
            })

    fi = results.get("feature_importance", {})
    if fi.get("bias_detected"):
        recs.append({
            "severity": "high",
            "title": "Protected attributes have high model influence",
            "detail": f"Protected features account for {fi.get('total_protected_influence', 'N/A')} of model decisions.",
            "action": "Retrain model with protected features removed or use adversarial debiasing. Apply fairness constraints during training.",
        })

    proxy = results.get("proxy_detection", {})
    if proxy.get("bias_detected"):
        high_proxies = [p for p in proxy.get("proxies", []) if p["risk"] == "high"]
        if high_proxies:
            names = ", ".join(p["feature"] for p in high_proxies[:3])
            recs.append({
                "severity": "high",
                "title": "High-risk proxy features detected",
                "detail": f"Features [{names}] are strongly correlated with protected attributes and may encode bias indirectly.",
                "action": "Remove or decorrelate these features. Even after removing protected attributes, these proxies can perpetuate discrimination.",
            })

    inter = results.get("intersectional_analysis", {})
    if inter.get("bias_detected"):
        recs.append({
            "severity": "high",
            "title": "Intersectional bias detected",
            "detail": f"'{inter.get('most_disadvantaged', '')}' faces compounded disadvantage vs '{inter.get('most_advantaged', '')}' (gap: {inter.get('gap', 'N/A')}).",
            "action": "Perform subgroup analysis. Simple single-attribute debiasing may not address compounded disparities. Consider group-specific interventions.",
        })

    health = results.get("dataset_health", {})
    for issue in health.get("issues", []):
        if issue["type"] == "critical":
            recs.append({
                "severity": "high",
                "title": "Dataset quality issue",
                "detail": issue["message"],
                "action": "Address data quality before drawing fairness conclusions. Small sample sizes can produce unreliable bias measurements.",
            })

    if not recs:
        recs.append({
            "severity": "low",
            "title": "No significant bias detected",
            "detail": "All fairness metrics are within acceptable thresholds.",
            "action": "Continue monitoring. Bias can emerge as data distributions shift over time. Schedule periodic audits.",
        })

    recs.sort(key=lambda r: {"critical": 0, "high": 1, "medium": 2, "low": 3}[r["severity"]])
    return recs


# ---------------------------------------------------------------------------
# Full audit orchestrator
# ---------------------------------------------------------------------------

def full_bias_audit(df: pd.DataFrame, target: str, protected_attrs: list[str] | None = None) -> dict[str, Any]:
    if protected_attrs is None:
        protected_attrs = detect_protected_attributes(df)

    results: dict[str, Any] = {
        "dataset_info": {
            "rows": len(df),
            "columns": len(df.columns),
            "column_names": list(df.columns),
            "target": target,
            "protected_attributes": protected_attrs,
            "target_distribution": {
                str(k): int(v) for k, v in df[target].value_counts().items()
            },
        },
        "dataset_health": dataset_health(df, target, protected_attrs),
        "attribute_analysis": {},
    }

    for attr in protected_attrs:
        if attr == target or attr not in df.columns:
            continue
        if df[attr].nunique() > 20:
            continue
        analysis = {
            "group_counts": {str(k): int(v) for k, v in df[attr].value_counts().items()},
            "demographic_parity": demographic_parity(df, attr, target),
            "disparate_impact": disparate_impact(df, attr, target),
            "equalized_odds": equalized_odds(df, attr, target),
            "equal_opportunity": equal_opportunity(df, attr, target),
            "predictive_parity": predictive_parity(df, attr, target),
            "treatment_equality": treatment_equality(df, attr, target),
            "statistical_test": statistical_parity_test(df, attr, target),
            "confusion_matrices": group_confusion_matrices(df, attr, target),
        }
        results["attribute_analysis"][attr] = analysis

    results["feature_importance"] = feature_importance_bias(df, target, protected_attrs)
    results["proxy_detection"] = proxy_detection(df, target, protected_attrs)
    results["correlation_matrix"] = correlation_matrix(df)
    results["theil_index"] = theil_index(df, target)
    results["intersectional_analysis"] = intersectional_bias(df, protected_attrs, target)
    results["recommendations"] = generate_recommendations(results)

    overall_scores = []
    for attr_data in results["attribute_analysis"].values():
        for metric_key in ["demographic_parity", "disparate_impact", "equalized_odds", "equal_opportunity", "predictive_parity"]:
            m = attr_data.get(metric_key, {})
            if "score" in m:
                overall_scores.append(m["score"])

    results["overall_fairness_score"] = _round(np.mean(overall_scores)) if overall_scores else 1.0
    results["bias_detected"] = any(
        m.get("bias_detected", False)
        for attr_data in results["attribute_analysis"].values()
        for m in attr_data.values()
        if isinstance(m, dict)
    )

    return results
