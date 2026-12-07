"""Checks that item lines collapse into the right orders, without a database.
Run: python test_load_orders.py
"""
import pandas as pd

from load_orders import COLUMNS, to_orders

lines = pd.DataFrame({
    "Invoice": ["100", "100", "C101"],
    "StockCode": ["85048", "22041", "85048"],
    "InvoiceDate": pd.to_datetime(["2010-01-05 10:01", "2010-01-05 10:00", "2010-01-09 09:00"]),
    "Customer ID": pd.array([7, 7, 7], dtype="Int64"),
    "Country": ["France"] * 3,
    "revenue": [20.0, 5.5, -20.0],
    "is_cancellation": [False, False, True],
})

orders = to_orders(lines)

assert list(orders.columns) == COLUMNS
assert len(orders) == 2
first = orders.iloc[0]
assert first.invoice == "100" and first["items"] == 2 and first.revenue == 25.5
assert first.ordered_at == pd.Timestamp("2010-01-05 10:00")  # earliest line time
assert orders.iloc[1].is_cancellation and orders.iloc[1].revenue == -20.0
print("load_orders tests passed")
