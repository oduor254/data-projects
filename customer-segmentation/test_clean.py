"""Checks every cleaning rule on a tiny hand-made table, so no download is needed.
Run: python test_clean.py
"""
import pandas as pd

from clean import clean

raw = pd.DataFrame({
    "Invoice":     ["1001", "1001", "1002", "1003", "1004", "C1005"],
    "StockCode":   ["85048", "85048", "22041", "POST", "21232", "85048"],
    "Description": ["LIGHTS", "LIGHTS", "FRAME", "POSTAGE", "BOX", "LIGHTS"],
    "Quantity":    [10, 10, 5, 1, 3, -4],
    "InvoiceDate": pd.to_datetime(["2010-01-01"] * 6),
    "Price":       [2.0, 2.0, 1.0, 18.0, 0.0, 2.0],
    "Customer ID": pd.array([1, 1, None, 1, 1, 1], dtype="Int64"),
    "Country":     ["United Kingdom"] * 6,
})

df, log = clean(raw)

# one row each removed: the duplicate, the missing customer, the postage, the zero price
assert [removed for _, removed, _ in log] == [0, 1, 1, 1, 1], log
assert list(df["Invoice"]) == ["1001", "C1005"]
assert list(df["is_cancellation"]) == [False, True]
# 10 x £2 bought, 4 x £2 returned: the customer is worth £12, not £20
assert df["revenue"].sum() == 12.0
print("clean tests passed")
