"""Churn step 2: train a logistic regression on the cut-off snapshot, and test it on customers it never saw.
Run after churn_features.py: python churn_model.py
"""
import json
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import precision_score, recall_score, roc_auc_score
from sklearn.model_selection import cross_val_score, train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import FunctionTransformer, StandardScaler

DATA = Path(__file__).parent / "data"
FEATURES = [
    "recency_days", "tenure_days", "orders", "orders_last_90d", "net_spend", "products",
    "returned_pct", "is_uk", "avg_order_value", "avg_days_between_orders",
]
LABELS = {
    "recency_days": "Days since last order", "tenure_days": "Days as a customer", "orders": "Orders placed",
    "orders_last_90d": "Orders in the last 90 days", "net_spend": "Net spend", "products": "Different products bought",
    "returned_pct": "% of spend returned", "is_uk": "Based in the UK", "avg_order_value": "Average order value",
    "avg_days_between_orders": "Average gap between orders",
}
RULE_DAYS = 90  # the common-sense baseline: no order in 90 days = churning


def make_model():
    # log1p tames the huge spread in money and counts (a few customers spend 1,000x the median);
    # scaling puts every feature on the same footing, so the coefficients are comparable
    return make_pipeline(
        FunctionTransformer(lambda X: np.log1p(np.clip(X, 0, None))),
        StandardScaler(),
        LogisticRegression(max_iter=1000),
    )


def evaluate(y_true, risk, threshold=0.5):
    predicted = risk >= threshold
    top = risk >= np.quantile(risk, 0.8)  # the 20% the model ranks riskiest
    return {
        "auc": round(roc_auc_score(y_true, risk), 3),
        "precision": round(precision_score(y_true, predicted), 3),
        "recall": round(recall_score(y_true, predicted), 3),
        "top20_churn_rate": round(float(y_true[top].mean()), 3),
    }


if __name__ == "__main__":
    df = pd.read_parquet(DATA / "churn_train.parquet")
    X, y = df[FEATURES], df["churned"]
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.25, stratify=y, random_state=42)

    model = make_model().fit(X_train, y_train)
    risk = model.predict_proba(X_test)[:, 1]
    rule = (X_test["recency_days"] > RULE_DAYS).astype(float)

    print(f"Test set: {len(y_test):,} customers the model never saw; {y_test.mean():.1%} churned\n")
    print("Model           ", evaluate(y_test.to_numpy(), risk))
    print(f"Rule (>{RULE_DAYS} days)  ", evaluate(y_test.to_numpy(), rule.to_numpy() + 1e-9 * X_test["recency_days"].to_numpy()))
    print(f"\nCalibration: average predicted risk {risk.mean():.1%} vs actual {y_test.mean():.1%}")

    cv = cross_val_score(make_model(), X, y, cv=5, scoring="roc_auc")
    print(f"5-fold cross-validated AUC: {cv.mean():.3f} (range {cv.min():.3f}-{cv.max():.3f})")

    coefs = pd.Series(model[-1].coef_[0], index=FEATURES).sort_values()
    print("\nEffect of a typical (1 standard deviation) increase in each feature on the odds of churning:")
    for f, c in coefs.items():
        print(f"  {LABELS[f]:<30} x{np.exp(c):.2f}")

    metrics = {
        "customers": len(df), "churn_rate": round(float(y.mean()), 3), "test_customers": len(y_test),
        "model": evaluate(y_test.to_numpy(), risk),
        "rule": evaluate(y_test.to_numpy(), rule.to_numpy() + 1e-9 * X_test["recency_days"].to_numpy()),
        "rule_days": RULE_DAYS,
        "cv_auc": [round(float(cv.mean()), 3), round(float(cv.min()), 3), round(float(cv.max()), 3)],
        "calibration": [round(float(risk.mean()), 3), round(float(y_test.mean()), 3)],
        "drivers": [{"feature": LABELS[f], "odds_ratio": round(float(np.exp(c)), 2)} for f, c in coefs.items()],
    }
    (DATA / "churn_metrics.json").write_text(json.dumps(metrics, indent=2))
