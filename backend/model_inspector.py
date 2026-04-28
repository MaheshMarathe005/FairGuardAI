from __future__ import annotations

import numpy as np
import pandas as pd
import pickle
import io
from typing import Any
from sklearn.preprocessing import LabelEncoder
from sklearn.model_selection import train_test_split
from sklearn.ensemble import GradientBoostingClassifier, RandomForestClassifier
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score, roc_auc_score

from bias_engine import (
    _round, _to_native, demographic_parity, disparate_impact,
    equalized_odds, equal_opportunity, predictive_parity,
    treatment_equality, statistical_parity_test, group_confusion_matrices,
    detect_protected_attributes, compute_group_rates,
)


def _encode_df(df: pd.DataFrame):
    df_enc = df.copy()
    encoders = {}
    for col in df_enc.select_dtypes(include=["object"]).columns:
        le = LabelEncoder()
        df_enc[col] = le.fit_transform(df_enc[col].astype(str))
        encoders[col] = le
    return df_enc, encoders


def _decode_df(df: pd.DataFrame, encoders: dict):
    df_dec = df.copy()
    for col, le in encoders.items():
        if col in df_dec.columns:
            df_dec[col] = le.inverse_transform(df_dec[col].astype(int))
    return df_dec


# ---------------------------------------------------------------------------
# Model loading
# ---------------------------------------------------------------------------

def load_model_from_bytes(data: bytes) -> Any:
    return pickle.loads(data)


# ---------------------------------------------------------------------------
# Prediction-based audit: user provides actual + predicted columns
# ---------------------------------------------------------------------------

def audit_predictions(df: pd.DataFrame, actual_col: str, predicted_col: str,
                      protected_attrs: list[str]) -> dict[str, Any]:
    results = {"mode": "prediction_audit"}
    overall_preds = df[predicted_col].values
    overall_actual = df[actual_col].values

    results["overall_metrics"] = {
        "accuracy": _round(accuracy_score(overall_actual, overall_preds)),
        "precision": _round(precision_score(overall_actual, overall_preds, zero_division=0)),
        "recall": _round(recall_score(overall_actual, overall_preds, zero_division=0)),
        "f1": _round(f1_score(overall_actual, overall_preds, zero_division=0)),
    }

    results["prediction_distribution"] = {
        "predicted_positive": int(overall_preds.sum()),
        "predicted_negative": int((overall_preds == 0).sum()),
        "actual_positive": int(overall_actual.sum()),
        "actual_negative": int((overall_actual == 0).sum()),
    }

    results["fairness_by_attribute"] = {}
    for attr in protected_attrs:
        if attr not in df.columns or attr in (actual_col, predicted_col):
            continue
        if df[attr].nunique() > 20:
            continue

        attr_result = {
            "group_counts": {str(k): int(v) for k, v in df[attr].value_counts().items()},
            "demographic_parity": demographic_parity(df, attr, predicted_col),
            "disparate_impact": disparate_impact(df, attr, predicted_col),
            "equalized_odds": equalized_odds(df, attr, actual_col, predicted_col),
            "equal_opportunity": equal_opportunity(df, attr, actual_col, predicted_col),
            "predictive_parity": predictive_parity(df, attr, actual_col, predicted_col),
            "treatment_equality": treatment_equality(df, attr, actual_col, predicted_col),
            "confusion_matrices": group_confusion_matrices(df, attr, actual_col, predicted_col),
        }

        pred_rates = compute_group_rates(df, attr, predicted_col)
        actual_rates = compute_group_rates(df, attr, actual_col)
        attr_result["rate_comparison"] = {
            "predicted_rates": {k: _round(v) for k, v in pred_rates.items()},
            "actual_rates": {k: _round(v) for k, v in actual_rates.items()},
        }

        results["fairness_by_attribute"][attr] = attr_result

    all_scores = []
    for attr_data in results["fairness_by_attribute"].values():
        for key in ["demographic_parity", "disparate_impact", "equalized_odds", "equal_opportunity", "predictive_parity"]:
            m = attr_data.get(key, {})
            if "score" in m:
                all_scores.append(m["score"])

    results["overall_fairness_score"] = _round(np.mean(all_scores)) if all_scores else 1.0
    results["bias_detected"] = any(
        m.get("bias_detected", False)
        for attr_data in results["fairness_by_attribute"].values()
        for m in attr_data.values()
        if isinstance(m, dict)
    )
    return results


# ---------------------------------------------------------------------------
# Model inspection: run an uploaded or trained model, audit predictions
# ---------------------------------------------------------------------------

def inspect_model(model, df: pd.DataFrame, target: str,
                  protected_attrs: list[str], test_size: float = 0.3) -> dict[str, Any]:
    df_enc, encoders = _encode_df(df)
    features = [c for c in df_enc.columns if c != target]
    X = df_enc[features].fillna(0)
    y = df_enc[target]

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=test_size, random_state=42, stratify=y
    )

    try:
        model.fit(X_train, y_train)
    except Exception:
        pass

    y_pred = model.predict(X_test)
    try:
        y_prob = model.predict_proba(X_test)[:, 1]
    except Exception:
        y_prob = y_pred.astype(float)

    test_df = X_test.copy()
    test_df[target] = y_test.values
    test_df["prediction"] = y_pred
    test_df = _decode_df(test_df, encoders)

    result = audit_predictions(test_df, target, "prediction", protected_attrs)
    result["mode"] = "model_inspection"
    result["model_type"] = type(model).__name__

    try:
        result["overall_metrics"]["auc_roc"] = _round(roc_auc_score(y_test, y_prob))
    except Exception:
        pass

    if hasattr(model, "feature_importances_"):
        imps = dict(zip(features, model.feature_importances_))
        imps = {k: _round(v) for k, v in sorted(imps.items(), key=lambda x: -x[1])}
        result["feature_importances"] = imps
        protected_imp = {k: v for k, v in imps.items() if k in protected_attrs}
        result["protected_feature_influence"] = _round(sum(protected_imp.values()))
    elif hasattr(model, "coef_"):
        coefs = dict(zip(features, np.abs(model.coef_[0]) if model.coef_.ndim > 1 else np.abs(model.coef_)))
        coefs = {k: _round(v) for k, v in sorted(coefs.items(), key=lambda x: -x[1])}
        result["feature_importances"] = coefs

    return result


# ---------------------------------------------------------------------------
# Counterfactual fairness: flip protected attributes, measure prediction change
# ---------------------------------------------------------------------------

def counterfactual_analysis(df: pd.DataFrame, target: str,
                           protected_attrs: list[str],
                           model=None) -> dict[str, Any]:
    df_enc, encoders = _encode_df(df)
    features = [c for c in df_enc.columns if c != target]
    X = df_enc[features].fillna(0)
    y = df_enc[target]

    if model is None:
        model = GradientBoostingClassifier(n_estimators=100, max_depth=4, random_state=42)

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.3, random_state=42, stratify=y
    )
    model.fit(X_train, y_train)

    original_preds = model.predict(X_test)
    original_probs = model.predict_proba(X_test)[:, 1]

    results = {"counterfactuals": {}}

    for attr in protected_attrs:
        if attr not in X_test.columns:
            continue

        unique_vals = df_enc[attr].unique()
        if len(unique_vals) < 2:
            continue

        flip_results = []
        for target_val in unique_vals:
            X_cf = X_test.copy()
            X_cf[attr] = target_val

            cf_preds = model.predict(X_cf)
            cf_probs = model.predict_proba(X_cf)[:, 1]

            flipped = int((original_preds != cf_preds).sum())
            flip_rate = _round(flipped / len(original_preds))
            avg_prob_change = _round(float(np.mean(np.abs(cf_probs - original_probs))))

            decoded_val = target_val
            if attr in encoders:
                try:
                    decoded_val = encoders[attr].inverse_transform([int(target_val)])[0]
                except Exception:
                    pass

            flip_results.append({
                "set_to": str(decoded_val),
                "predictions_changed": flipped,
                "flip_rate": flip_rate,
                "avg_probability_change": avg_prob_change,
            })

        flip_results.sort(key=lambda x: -x["flip_rate"])

        max_flip = max(r["flip_rate"] for r in flip_results) if flip_results else 0
        results["counterfactuals"][attr] = {
            "flips": flip_results,
            "max_flip_rate": max_flip,
            "is_causally_fair": max_flip < 0.05,
            "sensitivity": "high" if max_flip > 0.15 else "medium" if max_flip > 0.05 else "low",
        }

    total_attrs = len(results["counterfactuals"])
    unfair_attrs = sum(1 for v in results["counterfactuals"].values() if not v["is_causally_fair"])
    results["summary"] = {
        "attributes_tested": total_attrs,
        "causally_unfair": unfair_attrs,
        "overall_causal_fairness": total_attrs > 0 and unfair_attrs == 0,
    }

    return results


# ---------------------------------------------------------------------------
# Model comparison: with vs without protected features
# ---------------------------------------------------------------------------

def compare_models(df: pd.DataFrame, target: str,
                   protected_attrs: list[str]) -> dict[str, Any]:
    df_enc, encoders = _encode_df(df)
    features_all = [c for c in df_enc.columns if c != target]
    features_fair = [c for c in features_all if c not in protected_attrs]

    X_all = df_enc[features_all].fillna(0)
    X_fair = df_enc[features_fair].fillna(0)
    y = df_enc[target]

    X_all_train, X_all_test, y_train, y_test = train_test_split(
        X_all, y, test_size=0.3, random_state=42, stratify=y
    )

    fair_idx_train = X_all_train.index
    fair_idx_test = X_all_test.index
    X_fair_train = X_fair.loc[fair_idx_train]
    X_fair_test = X_fair.loc[fair_idx_test]

    model_all = GradientBoostingClassifier(n_estimators=100, max_depth=4, random_state=42)
    model_all.fit(X_all_train, y_train)
    pred_all = model_all.predict(X_all_test)
    prob_all = model_all.predict_proba(X_all_test)[:, 1]

    model_fair = GradientBoostingClassifier(n_estimators=100, max_depth=4, random_state=42)
    model_fair.fit(X_fair_train, y_train)
    pred_fair = model_fair.predict(X_fair_test)
    prob_fair = model_fair.predict_proba(X_fair_test)[:, 1]

    test_df = X_all_test.copy()
    test_df[target] = y_test.values
    test_df = _decode_df(test_df, encoders)

    test_df_all = test_df.copy()
    test_df_all["prediction"] = pred_all

    test_df_fair = test_df.copy()
    test_df_fair["prediction"] = pred_fair

    def _metrics(y_true, y_pred, y_prob):
        r = {
            "accuracy": _round(accuracy_score(y_true, y_pred)),
            "precision": _round(precision_score(y_true, y_pred, zero_division=0)),
            "recall": _round(recall_score(y_true, y_pred, zero_division=0)),
            "f1": _round(f1_score(y_true, y_pred, zero_division=0)),
        }
        try:
            r["auc_roc"] = _round(roc_auc_score(y_true, y_prob))
        except Exception:
            pass
        return r

    def _fairness_for_model(test_df_with_pred, attrs):
        fairness = {}
        for attr in attrs:
            if attr not in test_df_with_pred.columns:
                continue
            if test_df_with_pred[attr].nunique() > 20:
                continue
            fairness[attr] = {
                "demographic_parity": demographic_parity(test_df_with_pred, attr, "prediction"),
                "disparate_impact": disparate_impact(test_df_with_pred, attr, "prediction"),
                "equalized_odds": equalized_odds(test_df_with_pred, attr, target, "prediction"),
                "equal_opportunity": equal_opportunity(test_df_with_pred, attr, target, "prediction"),
            }
        return fairness

    result = {
        "model_with_protected": {
            "name": "With Protected Features",
            "features": features_all,
            "feature_count": len(features_all),
            "metrics": _metrics(y_test, pred_all, prob_all),
            "fairness": _fairness_for_model(test_df_all, protected_attrs),
        },
        "model_without_protected": {
            "name": "Without Protected Features",
            "features": features_fair,
            "feature_count": len(features_fair),
            "metrics": _metrics(y_test, pred_fair, prob_fair),
            "fairness": _fairness_for_model(test_df_fair, protected_attrs),
        },
    }

    def _avg_fairness(fairness_dict):
        scores = []
        for attr_data in fairness_dict.values():
            for m in attr_data.values():
                if isinstance(m, dict) and "score" in m:
                    scores.append(m["score"])
        return _round(np.mean(scores)) if scores else 1.0

    result["comparison"] = {
        "accuracy_with": result["model_with_protected"]["metrics"]["accuracy"],
        "accuracy_without": result["model_without_protected"]["metrics"]["accuracy"],
        "accuracy_drop": _round(
            result["model_with_protected"]["metrics"]["accuracy"] -
            result["model_without_protected"]["metrics"]["accuracy"]
        ),
        "fairness_with": _avg_fairness(result["model_with_protected"]["fairness"]),
        "fairness_without": _avg_fairness(result["model_without_protected"]["fairness"]),
        "fairness_improvement": _round(
            _avg_fairness(result["model_without_protected"]["fairness"]) -
            _avg_fairness(result["model_with_protected"]["fairness"])
        ),
    }

    return result


# ---------------------------------------------------------------------------
# Per-group model behavior / explainability
# ---------------------------------------------------------------------------

def per_group_explainability(df: pd.DataFrame, target: str,
                             protected_attrs: list[str]) -> dict[str, Any]:
    df_enc, encoders = _encode_df(df)
    features = [c for c in df_enc.columns if c != target]
    X = df_enc[features].fillna(0)
    y = df_enc[target]

    model = GradientBoostingClassifier(n_estimators=100, max_depth=4, random_state=42)
    model.fit(X, y)

    overall_imp = dict(zip(features, model.feature_importances_))
    overall_imp = {k: _round(v) for k, v in sorted(overall_imp.items(), key=lambda x: -x[1])}

    df_decoded = _decode_df(df_enc, encoders)

    group_analysis = {}
    for attr in protected_attrs:
        if attr not in df_decoded.columns:
            continue
        if df_decoded[attr].nunique() > 15:
            continue

        groups = {}
        for group_val in df_decoded[attr].unique():
            mask = df_decoded[attr] == group_val
            group_df_enc = df_enc[mask]
            if len(group_df_enc) < 20:
                continue

            X_group = group_df_enc[features].fillna(0)
            y_group = group_df_enc[target]
            preds = model.predict(X_group)
            probs = model.predict_proba(X_group)[:, 1]

            group_model = GradientBoostingClassifier(n_estimators=50, max_depth=3, random_state=42)
            try:
                group_model.fit(X_group, y_group)
                group_imp = dict(zip(features, group_model.feature_importances_))
                group_imp = {k: _round(v) for k, v in sorted(group_imp.items(), key=lambda x: -x[1])}
            except Exception:
                group_imp = {}

            groups[str(group_val)] = {
                "sample_size": int(mask.sum()),
                "actual_positive_rate": _round(float(y_group.mean())),
                "predicted_positive_rate": _round(float(preds.mean())),
                "avg_probability": _round(float(probs.mean())),
                "top_features": dict(list(group_imp.items())[:5]),
            }

        top_features = list(overall_imp.keys())[:5]
        importance_by_group = {}
        for feat in top_features:
            feat_vals = {}
            for gname, gdata in groups.items():
                feat_vals[gname] = gdata["top_features"].get(feat, 0)
            importance_by_group[feat] = feat_vals

        group_analysis[attr] = {
            "groups": groups,
            "importance_variation": importance_by_group,
        }

    return {
        "overall_importances": overall_imp,
        "group_analysis": group_analysis,
    }
