"""Step 3: Recency, Frequency and Monetary value per customer, each scored 1-5.

Recency   days since the customer's last purchase (lower is better)
Frequency number of separate orders, not counting cancellations
Monetary  net spend in £: purchases minus cancellations
Run: python rfm.py
"""
from pathlib import Path

import numpy as np
import pandas as pd

DATA = Path(__file__).parent / "data"


def compute_rfm(df, snapshot):
    """One row per customer. `snapshot` is the day we measure recency from."""
    purchases = df[~df["is_cancellation"]]
    rfm = pd.DataFrame({
        "last_purchase": purchases.groupby("Customer ID")["InvoiceDate"].max(),
        "frequency": purchases.groupby("Customer ID")["Invoice"].nunique(),
        "monetary": df.groupby("Customer ID")["revenue"].sum().round(2),  # all rows, so returns net off
    })
    rfm["recency"] = (snapshot - rfm["last_purchase"].dt.normalize()).dt.days  # whole days
    # customers with only cancellations, or who returned more than they bought in this period
    # (returns of orders from before the data starts), have no purchase value to score
    excluded = rfm[rfm["frequency"].isna() | (rfm["monetary"] <= 0)]
    rfm = rfm.drop(excluded.index)
    rfm["frequency"] = rfm["frequency"].astype(int)
    return rfm[["recency", "frequency", "monetary"]], excluded


def score(values, higher_is_better=True):
    """Split customers into 5 groups of about 20% each, 5 = best.

    Tied customers share their average rank, so identical customers always get the same score.
    That makes groups uneven where there are many ties (e.g. everyone with exactly 1 order).
    """
    percentile = values.rank(pct=True, ascending=higher_is_better)  # 0-1, ties averaged
    return np.ceil(percentile * 5).astype(int)


def add_scores(rfm):
    return rfm.assign(
        r_score=score(rfm["recency"], higher_is_better=False),
        f_score=score(rfm["frequency"]),
        m_score=score(rfm["monetary"]),
    )


if __name__ == "__main__":
    df = pd.read_parquet(DATA / "transactions_clean.parquet")
    snapshot = df["InvoiceDate"].max().normalize() + pd.Timedelta(days=1)
    rfm, excluded = compute_rfm(df, snapshot)
    rfm = add_scores(rfm)
    rfm.to_parquet(DATA / "rfm.parquet")

    print(f"Snapshot date: {snapshot:%d %b %Y}")
    print(f"Scored {len(rfm):,} customers; excluded {len(excluded):,} with no net purchases\n")
    print(rfm[["recency", "frequency", "monetary"]].describe().round(1).to_string(), "\n")
    print("Range and size of each score group:")
    for col, s in [("recency", "r_score"), ("frequency", "f_score"), ("monetary", "m_score")]:
        groups = rfm.groupby(s)[col].agg(["min", "max", "size"]).round(0).astype(int)
        print(f"  {col:<10}", "  ".join(f"{g}: {lo}-{hi} ({n:,})" for g, (lo, hi, n) in groups.iterrows()))
