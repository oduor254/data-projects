"""Step 2: clean the raw transactions for customer analysis.

Each rule is applied in order and logs how many rows it removed, so every decision is visible.
Cancellations are KEPT (with negative quantities) so that spend is netted off: a customer who
ordered £1,000 and returned £900 counts as a £100 customer.
Run: python clean.py
"""
from pathlib import Path

import pandas as pd

DATA = Path(__file__).parent / "data"

# Fees, postage and bookkeeping entries, not products a customer chose to buy.
NON_PRODUCT_CODES = {
    "POST", "DOT", "C2",               # postage and carriage
    "M", "D", "ADJUST", "ADJUST2",     # manual entries, discounts, adjustments
    "BANK CHARGES", "CRUK",            # bank charges, charity commission
    "TEST001", "TEST002",              # test products
}


def read_raw(path=DATA / "online_retail_II.csv"):
    return pd.read_csv(
        path,
        dtype={"Invoice": str, "StockCode": str, "Customer ID": "Int64"},
        parse_dates=["InvoiceDate"],
    )


def clean(df):
    """Return (clean DataFrame, list of (rule, rows removed, rows left))."""
    log = []

    def apply(rule, keep):
        nonlocal df
        before = len(df)
        df = df[keep]
        log.append((rule, before - len(df), len(df)))

    log.append(("Raw rows", 0, len(df)))
    apply("Exact duplicate rows", ~df.duplicated())
    apply("No customer ID (can't be tied to a customer)", df["Customer ID"].notna())
    apply("Fees, postage and adjustments, not products", ~df["StockCode"].str.upper().isin(NON_PRODUCT_CODES))
    apply("Price of zero or less (free items, write-offs)", df["Price"] > 0)

    df = df.assign(
        is_cancellation=df["Invoice"].str.startswith("C"),
        revenue=df["Quantity"] * df["Price"],  # negative for cancellations, which nets them off
    )
    return df.reset_index(drop=True), log


if __name__ == "__main__":
    clean_df, log = clean(read_raw())
    for rule, removed, left in log:
        print(f"{rule:<50} -{removed:>9,}  {left:>11,} left")
    clean_df.to_parquet(DATA / "transactions_clean.parquet", index=False)
    pd.DataFrame(log, columns=["rule", "removed", "left"]).to_csv(DATA / "cleaning_log.csv", index=False)
    cancels = clean_df["is_cancellation"]
    print(f"\nKept {cancels.sum():,} cancellation rows, worth £{-clean_df.loc[cancels, 'revenue'].sum():,.0f}, to net off.")
    print(f"Net revenue: £{clean_df['revenue'].sum():,.0f} from {clean_df['Customer ID'].nunique():,} customers.")
