"""One-off load of historical weather, reusing the pipeline's transform and load steps.
Run: python backfill.py 2020-01-01 2026-12-02
"""
import sys
import time

import requests

from pipeline import CITIES, load, transform

ARCHIVE_URL = "https://archive-api.open-meteo.com/v1/archive"


def extract_history(lat, lon, start_date, end_date):
    params = {
        "latitude": lat,
        "longitude": lon,
        "daily": "temperature_2m_max,temperature_2m_min,precipitation_sum",
        "timezone": "auto",  # each city's own local days
        "start_date": start_date,
        "end_date": end_date,
    }
    for attempt in range(3):
        response = requests.get(ARCHIVE_URL, params=params, timeout=120)
        if response.status_code != 429:
            break
        print("Rate limited by the API, waiting 60 seconds...")
        time.sleep(60)  # the free tier limits calls per minute
    response.raise_for_status()
    return response.json()


if __name__ == "__main__":
    start_date, end_date = sys.argv[1], sys.argv[2]
    all_rows = []
    for city, (lat, lon) in CITIES.items():
        all_rows += transform(city, extract_history(lat, lon, start_date, end_date))
    load(all_rows)
    print(f"Backfilled {len(all_rows)} rows from {start_date} to {end_date}")
