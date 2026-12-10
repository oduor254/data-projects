"""Checks churn features and labels on a tiny hand-made table, including that nothing after the cut-off leaks in.
Run: python test_churn_features.py
"""
import pandas as pd

from churn_features import build

d = pd.to_datetime
tx = pd.DataFrame({
    "Customer ID": [1, 1, 1, 2, 2, 3, 1],
    "Invoice":     ["A", "B", "C1", "D", "E", "F", "G"],
    "StockCode":   ["x", "y", "y", "x", "x", "x", "z"],
    "InvoiceDate": d(["2011-01-01", "2011-05-01", "2011-05-10", "2011-04-01", "2011-08-01", "2009-12-01", "2011-12-01"]),
    "revenue":     [100.0, 50.0, -15.0, 40.0, 60.0, 10.0, 999.0],
    "is_cancellation": [False, False, True, False, False, False, False],
    "Country": ["United Kingdom"] * 4 + ["United Kingdom", "France", "United Kingdom"],
})

f = build(tx, cutoff=d("2011-06-01"), horizon_days=183)

# customer 3 last ordered 18 months before the cut-off: already gone, not "at risk"
assert list(f.index) == [1, 2]
c1 = f.loc[1]
assert c1.recency_days == 31 and c1.orders == 2 and c1.tenure_days == 151
assert c1.net_spend == 135.0                # 100 + 50 - 15; the 999 order after the cut-off is NOT counted
assert c1.returned_pct == 10.0              # 15 returned of 150 bought
assert c1.products == 2 and c1.avg_days_between_orders == 151
assert c1.churned == 1                      # the 1 Dec order is after the 6-month window
assert f.loc[2].churned == 0                # ordered again on 1 Aug
assert f.loc[2].avg_days_between_orders == 61   # one order: its whole tenure so far
print("churn feature tests passed")
