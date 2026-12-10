"""Step 5: write a small JSON summary for the website (a few KB, so the raw data never leaves this machine).
Run after clean.py, rfm.py and segments.py: python report.py
"""
import json
from pathlib import Path

import pandas as pd

from journey import journey
from segments import SEGMENTS, summarise

HERE = Path(__file__).parent
DATA = HERE / "data"
OUT = HERE.parent / "weather-dashboard" / "app" / "customers" / "rfm-summary.json"

transactions = pd.read_parquet(
    DATA / "transactions_clean.parquet",
    columns=["Customer ID", "Invoice", "InvoiceDate", "Country", "is_cancellation"],
)
customers = pd.read_parquet(DATA / "customers_segmented.parquet")
summary = summarise(customers)
by_spend = customers["monetary"].sort_values(ascending=False)
total = by_spend.sum()

# the 10 biggest customers by net spend, with where they are and how they buy
country = transactions.groupby("Customer ID")["Country"].agg(lambda c: c.mode()[0])
first_order = transactions[~transactions["is_cancellation"]].groupby("Customer ID")["InvoiceDate"].min()
top10 = [
    {
        "customer_id": int(cid),
        "country": country[cid],
        "segment": row["segment"],
        "orders": int(row["frequency"]),
        "spend": round(float(row["monetary"])),
        "pct_revenue": round(100 * float(row["monetary"]) / total, 1),
        "first_order": f"{first_order[cid]:%Y-%m-%d}",
        "days_since_last_order": int(row["recency"]),
    }
    for cid, row in customers.sort_values("monetary", ascending=False).head(10).iterrows()
]

score_ranges = {}
for col, s in [("recency", "r_score"), ("frequency", "f_score"), ("monetary", "m_score")]:
    groups = customers.groupby(s)[col].agg(["min", "max"])
    score_ranges[col] = {int(g): [round(float(lo)), round(float(hi))] for g, (lo, hi) in groups.iterrows()}

report = {
    "period": [f"{transactions['InvoiceDate'].min():%Y-%m-%d}", f"{transactions['InvoiceDate'].max():%Y-%m-%d}"],
    "customers": len(customers),
    "revenue": round(float(total)),
    "top20_revenue_pct": round(100 * by_spend.head(len(by_spend) // 5).sum() / total, 1),
    "cleaning": pd.read_csv(DATA / "cleaning_log.csv").to_dict("records"),
    "score_ranges": score_ranges,
    "top10": top10,
    "top10_revenue_pct": round(100 * by_spend.head(10).sum() / total, 1),
    "journey": journey(transactions[transactions["Customer ID"].isin(customers.index)]),
    "segments": [
        {"name": name, "action": SEGMENTS[name], **{k: (v.item() if hasattr(v, "item") else v) for k, v in row.items()}}
        for name, row in summary.iterrows()
    ],
}
OUT.write_text(json.dumps(report, indent=2), encoding="utf-8")
print(f"Wrote {OUT} ({OUT.stat().st_size / 1024:.1f} KB)")
