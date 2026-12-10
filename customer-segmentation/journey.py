"""Customer journey: how many customers reach their 2nd, 3rd, 5th, 10th order, and how long each step takes."""
import pandas as pd

STEPS = [1, 2, 3, 5, 10]


def journey(transactions):
    """One row per step: customers who placed at least N orders, and the median days from order N-1 to N."""
    orders = (
        transactions.loc[~transactions["is_cancellation"], ["Customer ID", "Invoice", "InvoiceDate"]]
        .groupby(["Customer ID", "Invoice"], as_index=False)["InvoiceDate"].min()
        .sort_values(["Customer ID", "InvoiceDate"])
    )
    orders["order_number"] = orders.groupby("Customer ID").cumcount() + 1
    orders["days_since_previous"] = orders.groupby("Customer ID")["InvoiceDate"].diff().dt.days

    starters = orders["Customer ID"].nunique()
    rows = []
    for step in STEPS:
        reached = orders[orders["order_number"] == step]
        rows.append({
            "order": step,
            "customers": len(reached),
            "pct_of_all": round(100 * len(reached) / starters, 1),
            # median gap from the previous order to this one (none for the first order)
            "median_days_from_previous": None if step == 1 else float(reached["days_since_previous"].median()),
        })
    return rows
