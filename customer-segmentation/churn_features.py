"""Churn step 1: describe each customer as of a cut-off date, and label whether they churned after it.

Churned = no order in the `horizon` days after the cut-off. Features use ONLY data from before the
cut-off, so the model can't peek at the answer (that mistake is called leakage).
Run: python churn_features.py
"""
from pathlib import Path

import pandas as pd

DATA = Path(__file__).parent / "data"
HORIZON_DAYS = 183    # about 6 months: ~3x the typical 56-day gap between orders
ACTIVE_WINDOW = 365   # only customers who ordered in the year before the cut-off are "at risk"


def build(transactions, cutoff, horizon_days=HORIZON_DAYS):
    """One row per customer active in the year before `cutoff`, with features and (if known) the churn label."""
    past = transactions[transactions["InvoiceDate"] < cutoff]
    buys = past[~past["is_cancellation"]]
    orders = buys.groupby(["Customer ID", "Invoice"])["InvoiceDate"].min().reset_index()
    by_customer = orders.groupby("Customer ID")["InvoiceDate"]
    days_ago = lambda s: (cutoff - s).dt.days

    f = pd.DataFrame({
        "recency_days": days_ago(by_customer.max()),
        "tenure_days": days_ago(by_customer.min()),
        "orders": by_customer.size(),
        "orders_last_90d": orders[orders["InvoiceDate"] >= cutoff - pd.Timedelta(days=90)].groupby("Customer ID").size(),
        "net_spend": past.groupby("Customer ID")["revenue"].sum(),
        "products": buys.groupby("Customer ID")["StockCode"].nunique(),
        "returned_pct": 100 * -past[past["is_cancellation"]].groupby("Customer ID")["revenue"].sum()
                        / buys.groupby("Customer ID")["revenue"].sum(),
        "is_uk": past.groupby("Customer ID")["Country"].agg(lambda c: c.mode()[0] == "United Kingdom"),
    })
    f = f[f["recency_days"] < ACTIVE_WINDOW].fillna({"orders_last_90d": 0, "returned_pct": 0})
    f["avg_order_value"] = f["net_spend"] / f["orders"]
    # average gap between orders; for one-order customers, their whole tenure is the gap so far
    f["avg_days_between_orders"] = f["tenure_days"] / (f["orders"] - 1).clip(lower=1)
    f = f.astype({"orders_last_90d": int, "is_uk": int}).round(2)

    end = cutoff + pd.Timedelta(days=horizon_days)
    if transactions["InvoiceDate"].max() >= end - pd.Timedelta(days=1):
        future = transactions[(transactions["InvoiceDate"] >= cutoff) & (transactions["InvoiceDate"] < end)
                              & ~transactions["is_cancellation"]]
        f["churned"] = (~f.index.isin(future["Customer ID"])).astype(int)
    return f


if __name__ == "__main__":
    tx = pd.read_parquet(DATA / "transactions_clean.parquet")
    cutoff = tx["InvoiceDate"].max().normalize() + pd.Timedelta(days=1) - pd.Timedelta(days=HORIZON_DAYS)
    train = build(tx, cutoff)
    train.to_parquet(DATA / "churn_train.parquet")
    print(f"Cut-off {cutoff:%d %b %Y}: {len(train):,} active customers, {train['churned'].mean():.1%} churned in the next {HORIZON_DAYS} days\n")
    pd.set_option("display.width", 200)
    print("Median of each feature, churned (1) vs stayed (0):")
    print(train.groupby("churned").median().T.round(1).to_string())
