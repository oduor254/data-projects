"""Checks the RFM numbers and scores on a tiny hand-made table.
Run: python test_rfm.py
"""
import pandas as pd

from rfm import compute_rfm, score

df = pd.DataFrame({
    "Customer ID": [1, 1, 1, 2, 3],
    "Invoice": ["100", "100", "101", "102", "C103"],
    "InvoiceDate": pd.to_datetime(["2011-12-01", "2011-12-01", "2011-12-08", "2011-11-09", "2011-12-05"]),
    "revenue": [10.0, 5.0, 20.0, 7.5, -30.0],
    "is_cancellation": [False, False, False, False, True],
})

rfm, excluded = compute_rfm(df, snapshot=pd.Timestamp("2011-12-10"))

# customer 1: last bought 2 days before the snapshot, 2 orders (two rows of invoice 100 are one order), £35
assert rfm.loc[1].tolist() == [2, 2, 35.0], rfm.loc[1]
assert rfm.loc[2].tolist() == [31, 1, 7.5], rfm.loc[2]
# customer 3 only cancelled, so there is nothing to score
assert list(excluded.index) == [3]

# 10 customers -> 2 per score group; most recent (lowest days) gets 5
days = pd.Series([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
assert score(days, higher_is_better=False).tolist() == [5, 5, 4, 4, 3, 3, 2, 2, 1, 1]
# identical customers always share a score: the eight 1-order customers all get the same one
assert score(pd.Series([1] * 8 + [5, 9])).tolist() == [3] * 8 + [5, 5]
print("rfm tests passed")
