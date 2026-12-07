"""Run one of the SQL files against the database and print the result.
Run: python run_sql.py sql/01_cohort_retention.sql   (DATABASE_URL in .env or the environment)
"""
import os
import sys

import pandas as pd
import psycopg
from dotenv import load_dotenv


def run(path):
    with psycopg.connect(os.environ["DATABASE_URL"]) as conn:
        cur = conn.execute(open(path, encoding="utf-8").read())
        return pd.DataFrame(cur.fetchall(), columns=[c.name for c in cur.description])


if __name__ == "__main__":
    load_dotenv()
    pd.set_option("display.width", 200, "display.max_rows", 60)
    print(run(sys.argv[1]).to_string(index=False))
