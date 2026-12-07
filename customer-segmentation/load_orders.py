"""Retention step 1: load one row per order into Postgres, for the SQL cohort analysis.

Run load_data.py and clean.py first; they produce the cleaned file.
The load is a full refresh in one transaction (empty the table, then bulk-copy every order),
so it can be re-run safely and the table is never left half-loaded.
Run: python load_orders.py   (DATABASE_URL in .env or the environment)
"""
import os
from pathlib import Path

import pandas as pd
import psycopg
from dotenv import load_dotenv

HERE = Path(__file__).resolve().parent
CLEAN = HERE / "data" / "transactions_clean.parquet"
COLUMNS = ["invoice", "customer_id", "ordered_at", "country", "items", "revenue", "is_cancellation"]


def to_orders(df):
    """Collapse item lines into one row per invoice."""
    orders = df.groupby("Invoice", as_index=False).agg(
        customer_id=("Customer ID", "first"),
        ordered_at=("InvoiceDate", "min"),  # a few orders have lines entered a minute apart
        country=("Country", "first"),
        items=("StockCode", "size"),
        revenue=("revenue", "sum"),
        is_cancellation=("is_cancellation", "first"),
    )
    orders["revenue"] = orders["revenue"].round(2)
    return orders.rename(columns={"Invoice": "invoice"})[COLUMNS]


def load(orders, url):
    with psycopg.connect(url) as conn:  # commits on success, rolls back on any error
        conn.execute((HERE / "schema.sql").read_text())
        conn.execute("TRUNCATE retail_orders")
        with conn.cursor().copy(f"COPY retail_orders ({', '.join(COLUMNS)}) FROM STDIN") as copy:
            for row in orders.itertuples(index=False):
                copy.write_row(row)
        return conn.execute("SELECT COUNT(*), COUNT(DISTINCT customer_id) FROM retail_orders").fetchone()


if __name__ == "__main__":
    load_dotenv()
    orders = to_orders(pd.read_parquet(CLEAN))
    rows, customers = load(orders, os.environ["DATABASE_URL"])
    print(f"Loaded {rows:,} orders from {customers:,} customers into retail_orders")
