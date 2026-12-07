"""Step 1: download Online Retail II and combine its two yearly sheets into one CSV.

Reading the 45 MB Excel file takes about a minute; the CSV loads in a few seconds,
so the analysis reads the CSV.
Run: python load_data.py
"""
import io
import zipfile
from pathlib import Path
from urllib.request import urlopen

import pandas as pd

URL = "https://archive.ics.uci.edu/static/public/502/online+retail+ii.zip"
DATA = Path(__file__).parent / "data"
EXCEL = DATA / "online_retail_II.xlsx"
CSV = DATA / "online_retail_II.csv"

if not EXCEL.exists():
    print("Downloading the dataset from the UCI Machine Learning Repository...")
    DATA.mkdir(exist_ok=True)
    with urlopen(URL, timeout=120) as response:
        zipfile.ZipFile(io.BytesIO(response.read())).extract(EXCEL.name, DATA)

# sheet_name=None reads every sheet into a dict: {"Year 2009-2010": DataFrame, "Year 2010-2011": DataFrame}
sheets = pd.read_excel(EXCEL, sheet_name=None, dtype={"Invoice": str, "StockCode": str})
df = pd.concat(sheets.values(), ignore_index=True)
df.to_csv(CSV, index=False)

print(f"Sheets: {list(sheets)}")
print(f"Saved {len(df):,} rows and {df.shape[1]} columns to {CSV.name}")
