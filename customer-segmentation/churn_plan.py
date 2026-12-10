"""Churn steps 3-4: score every active customer's churn risk today, and assign each one a recovery action.

The model learned from the June 2011 snapshot (churn_features.py) and is applied to the latest data.
Writes the website summary to weather-dashboard/app/customers/churn/churn-summary.json.
Run after churn_features.py and churn_model.py: python churn_plan.py
"""
import json
from pathlib import Path

import pandas as pd

from churn_features import build
from churn_model import FEATURES, make_model

HERE = Path(__file__).resolve().parent
DATA = HERE / "data"
OUT = HERE.parent / "weather-dashboard" / "app" / "customers" / "churn" / "churn-summary.json"
HIGH_RISK, MEDIUM_RISK = 0.60, 0.35
CALL_LIST_SIZE = 100  # personal calls a small sales team can make in two weeks

# One action per (risk, value) group. success = ASSUMED share of at-risk customers each action keeps;
# these are planning assumptions to replace with real results once the campaigns run.
PLAYBOOK = {
    "Account manager call": {
        "who": f"The {CALL_LIST_SIZE} customers with the most revenue at risk (risk × normal spend)",
        "action": "Account manager phones within 2 weeks: ask how things are going and whether anything changed, fix any problem, offer a volume discount on their usual products. Follow up after 30 days.",
        "channel": "Phone, then email", "timing": "Within 2 weeks", "success": 0.20,
    },
    "Proactive check-in": {
        "who": "Medium or high risk, high value (top 25% by normal spend)",
        "action": "Account manager email timed to their usual reorder gap, with early access to the new season’s range.",
        "channel": "Personal email", "timing": "Within 2 weeks", "success": 0.15,
    },
    "Second-order offer": {
        "who": "High risk, only one order so far",
        "action": "Welcome-back email with a time-limited discount on a second order and recommendations based on their first.",
        "channel": "Automated email", "timing": "Within 2 weeks", "success": 0.10,
    },
    "Automated win-back": {
        "who": "High risk, lower value",
        "action": "Three-email ‘we miss you’ series over 3 weeks: bestsellers, then a 10% voucher, then a last reminder.",
        "channel": "Automated email", "timing": "Starts this month", "success": 0.10,
    },
    "Reorder nudges": {
        "who": "Medium risk, lower value",
        "action": "Reminder emails timed to their usual gap between orders, featuring products they bought before.",
        "channel": "Automated email", "timing": "Ongoing", "success": 0.08,
    },
    "Keep warm": {
        "who": "Low risk",
        "action": "No special spend: regular newsletter; loyalty perks for high-value customers.",
        "channel": "Newsletter", "timing": "Ongoing", "success": 0.0,
    },
}


def plan_for(risk, high_value, orders, top_loss):
    """Which recovery action a customer gets. `top_loss`: among the CALL_LIST_SIZE biggest expected losses."""
    if top_loss:
        return "Account manager call"
    if risk >= MEDIUM_RISK and high_value:
        return "Proactive check-in"
    if risk >= HIGH_RISK:
        return "Second-order offer" if orders == 1 else "Automated win-back"
    if risk >= MEDIUM_RISK:
        return "Reorder nudges"
    return "Keep warm"


if __name__ == "__main__":
    tx = pd.read_parquet(DATA / "transactions_clean.parquet")
    train = pd.read_parquet(DATA / "churn_train.parquet")
    metrics = json.loads((DATA / "churn_metrics.json").read_text())
    model = make_model().fit(train[FEATURES], train["churned"])

    today = tx["InvoiceDate"].max().normalize() + pd.Timedelta(days=1)
    now = build(tx, today)  # same features as training, as of today; the future isn't known yet, so no label
    now["risk"] = model.predict_proba(now[FEATURES])[:, 1]

    # what they normally spend in 6 months, from their whole history: recent spend would undervalue exactly
    # the lapsing customers we care about. At least half a year of history, so one big first order isn't
    # mistaken for a huge yearly rate.
    now["expected_6m_spend"] = (now["net_spend"] / now["tenure_days"].clip(lower=182) * 182).clip(lower=0)
    now["revenue_at_risk"] = now["risk"] * now["expected_6m_spend"]
    high_value = now["expected_6m_spend"] >= now["expected_6m_spend"].quantile(0.75)
    top_loss = now.index.isin(now["revenue_at_risk"].nlargest(CALL_LIST_SIZE).index)
    now["plan"] = [plan_for(r, hv, o, t) for r, hv, o, t in zip(now["risk"], high_value, now["orders"], top_loss)]

    plan = []
    for name, p in PLAYBOOK.items():
        group = now[now["plan"] == name]
        plan.append({
            "name": name, **p,
            "customers": len(group),
            "avg_risk_pct": round(100 * group["risk"].mean(), 1) if len(group) else 0,
            "revenue_at_risk": round(float(group["revenue_at_risk"].sum())),
            "revenue_saved": round(float(group["revenue_at_risk"].sum() * p["success"])),
            "expected_churners": round(float(group["risk"].sum())),
            "churners_prevented": round(float(group["risk"].sum() * p["success"])),
        })

    country = tx.groupby("Customer ID")["Country"].agg(lambda c: c.mode()[0])
    calls = now[now["plan"] == "Account manager call"].sort_values("revenue_at_risk", ascending=False).head(15)
    summary = {
        "today": f"{today:%Y-%m-%d}",
        "cutoff": f"{today - pd.Timedelta(days=183):%Y-%m-%d}",
        "metrics": metrics,
        "active_customers": len(now),
        "high_risk_customers": int((now["risk"] >= HIGH_RISK).sum()),
        "expected_churners": round(float(now["risk"].sum())),
        "expected_6m_revenue": round(float(now["expected_6m_spend"].sum())),
        "revenue_at_risk": round(float(now["revenue_at_risk"].sum())),
        "risk_bands": [
            {"band": label, "customers": int(mask.sum()), "revenue_at_risk": round(float(now.loc[mask, "revenue_at_risk"].sum()))}
            for label, mask in [
                ("Low (under 35%)", now["risk"] < MEDIUM_RISK),
                ("Medium (35–60%)", now["risk"].between(MEDIUM_RISK, HIGH_RISK, inclusive="left")),
                ("High (60%+)", now["risk"] >= HIGH_RISK),
            ]
        ],
        "call_list_size": CALL_LIST_SIZE,
        "plan": plan,
        "call_list": [
            {
                "customer_id": int(cid), "country": country[cid], "risk_pct": round(100 * r["risk"]),
                "days_since_last_order": int(r["recency_days"]), "orders": int(r["orders"]),
                "usual_gap_days": round(r["avg_days_between_orders"]), "normal_6m_spend": round(r["expected_6m_spend"]),
                "revenue_at_risk": round(r["revenue_at_risk"]),
            }
            for cid, r in calls.iterrows()
        ],
    }
    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text(json.dumps(summary, indent=2, ensure_ascii=False), encoding="utf-8")

    pd.set_option("display.width", 220)
    print(f"Scored {len(now):,} active customers as of {today:%d %b %Y}")
    print(f"Expected 6-month revenue £{summary['expected_6m_revenue']:,}; at risk £{summary['revenue_at_risk']:,}\n")
    print(pd.DataFrame(summary["risk_bands"]).to_string(index=False), "\n")
    print(pd.DataFrame(plan)[["name", "customers", "avg_risk_pct", "revenue_at_risk", "success", "revenue_saved"]].to_string(index=False))
    print("\nTop of the call list:\n", pd.DataFrame(summary["call_list"]).head(5).to_string(index=False))
