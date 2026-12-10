"""Checks the journey funnel on a tiny hand-made table.
Run: python test_journey.py
"""
import pandas as pd

from journey import journey

tx = pd.DataFrame({
    "Customer ID": [1, 1, 1, 1, 2, 2],
    "Invoice": ["A", "A", "B", "C", "D", "C9"],
    "InvoiceDate": pd.to_datetime(["2010-01-01", "2010-01-01", "2010-01-11", "2010-02-10", "2010-03-01", "2010-03-05"]),
    "is_cancellation": [False, False, False, False, False, True],
})

steps = {r["order"]: r for r in journey(tx)}

assert steps[1]["customers"] == 2 and steps[1]["pct_of_all"] == 100.0
# only customer 1 placed a 2nd and 3rd order (customer 2's second invoice is a cancellation)
assert steps[2]["customers"] == 1 and steps[2]["pct_of_all"] == 50.0
assert steps[2]["median_days_from_previous"] == 10.0   # 1 Jan -> 11 Jan
assert steps[3]["median_days_from_previous"] == 30.0   # 11 Jan -> 10 Feb
assert steps[5]["customers"] == 0
print("journey tests passed")
