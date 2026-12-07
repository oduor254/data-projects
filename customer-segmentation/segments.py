"""Step 4: name each customer's segment from their Recency and Frequency scores, then size the segments.

The standard RFM segment map: a 5x5 grid of R score (rows) against F score (columns).
Monetary isn't used for naming (it moves with frequency), but it's how we measure each segment's value.
Run: python segments.py
"""
from pathlib import Path

import pandas as pd

DATA = Path(__file__).parent / "data"

# Ordered best to worst, with the action marketing should take. Used for reports and the website.
SEGMENTS = {
    "Champions": "Bought recently, buy often. Reward them, ask for reviews, offer early access.",
    "Loyal": "Buy often. Upsell higher-value products, offer loyalty perks.",
    "Potential loyalists": "Recent, with a few orders. Offer membership or a loyalty programme.",
    "New": "First order very recently. Welcome series, make the second order easy.",
    "Promising": "Recent one-time buyers. Build awareness with product recommendations.",
    "Need attention": "Average on recency and frequency. Limited-time offers based on past purchases.",
    "About to sleep": "Fading, with few orders. Share bestsellers and discounts before they're gone.",
    "At risk": "Used to buy often, not lately. Personalised win-back emails, urgently.",
    "Can't lose them": "Were among the most frequent buyers, gone quiet. Personal outreach.",
    "Hibernating": "Long gone, few orders. Cheap reactivation only; don't overspend.",
}


def segment(r, f):
    """Segment name for an R score and F score (1-5 each, 5 = best)."""
    if r <= 2:
        return "Hibernating" if f <= 2 else "At risk" if f <= 4 else "Can't lose them"
    if r == 3:
        return "About to sleep" if f <= 2 else "Need attention" if f == 3 else "Loyal"
    if f >= 4:
        return "Champions" if r == 5 else "Loyal"
    if f >= 2:
        return "Potential loyalists"
    return "New" if r == 5 else "Promising"


def summarise(customers):
    """One row per segment: how many customers, how much revenue, and what a typical member looks like."""
    total_customers, total_revenue = len(customers), customers["monetary"].sum()
    summary = customers.groupby("segment").agg(
        customers=("monetary", "size"),
        revenue=("monetary", "sum"),
        median_recency_days=("recency", "median"),
        median_orders=("frequency", "median"),
        median_spend=("monetary", "median"),
    ).reindex(list(SEGMENTS)).dropna(how="all")
    summary.insert(1, "pct_customers", (100 * summary["customers"] / total_customers).round(1))
    summary.insert(3, "pct_revenue", (100 * summary["revenue"] / total_revenue).round(1))
    return summary.round({"revenue": 0, "median_recency_days": 0, "median_orders": 0, "median_spend": 0})


if __name__ == "__main__":
    customers = pd.read_parquet(DATA / "rfm.parquet")
    customers["segment"] = [segment(r, f) for r, f in zip(customers["r_score"], customers["f_score"])]
    customers.to_parquet(DATA / "customers_segmented.parquet")
    summary = summarise(customers)
    summary.to_csv(DATA / "segment_summary.csv")
    print(summary.to_string())
