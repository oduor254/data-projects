import os
from datetime import date, datetime

import psycopg
import requests
from dotenv import load_dotenv

API_URL = "https://api.open-meteo.com/v1/forecast"

CITIES = {
    # Africa
    "Nairobi": (-1.2864, 36.8172),
    "Mombasa": (-4.0435, 39.6682),
    "Lagos": (6.5244, 3.3792),
    "Cairo": (30.0444, 31.2357),
    "Johannesburg": (-26.2041, 28.0473),
    # Europe
    "London": (51.5072, -0.1276),
    "Paris": (48.8566, 2.3522),
    # Americas
    "New York": (40.7128, -74.0060),
    "São Paulo": (-23.5505, -46.6333),
    # Asia
    "Tokyo": (35.6762, 139.6503),
    "Mumbai": (19.0760, 72.8777),
    "Singapore": (1.3521, 103.8198),
    "Dubai": (25.2048, 55.2708),
    # Oceania
    "Sydney": (-33.8688, 151.2093),
}


def extract(lat, lon):
    """Call the API for one location and return the raw JSON as a dict."""
    params = {
        "latitude": lat,
        "longitude": lon,
        "daily": "temperature_2m_max,temperature_2m_min,precipitation_sum",
        "timezone": "auto",  # each city's own local days
        "past_days": 7,
        "forecast_days": 0,  # completed days only, no forecasts
    }
    response = requests.get(API_URL, params=params, timeout=30)
    response.raise_for_status()  # stop with a clear error on a 4xx/5xx reply
    return response.json()


def transform(city, raw):
    """Turn the API's column lists into one row per day, keeping only what we store."""
    daily = raw["daily"]
    rows = []
    for day, temp_max, temp_min, rain in zip(
        daily["time"],
        daily["temperature_2m_max"],
        daily["temperature_2m_min"],
        daily["precipitation_sum"],
    ):
        if temp_max is None and temp_min is None and rain is None:
            continue  # the API has no readings for this day: skip an empty row
        rows.append((city, date.fromisoformat(day), temp_max, temp_min, rain))
    return rows


UPSERT_SQL = """
    INSERT INTO daily_weather (city, date, temp_max_c, temp_min_c, precipitation_mm)
    VALUES (%s, %s, %s, %s, %s)
    ON CONFLICT (city, date) DO UPDATE SET
        temp_max_c       = EXCLUDED.temp_max_c,
        temp_min_c       = EXCLUDED.temp_min_c,
        precipitation_mm = EXCLUDED.precipitation_mm,
        loaded_at        = now()
"""


def load(rows):
    """Insert rows; a row for an existing (city, date) updates it instead of duplicating."""
    load_dotenv()  # reads DATABASE_URL from the .env file
    with psycopg.connect(os.environ["DATABASE_URL"]) as conn:
        with conn.cursor() as cur:
            cur.executemany(UPSERT_SQL, rows)
    # leaving the "with" block commits; an error inside it rolls everything back


if __name__ == "__main__":
    all_rows = []
    for city, (lat, lon) in CITIES.items():
        all_rows += transform(city, extract(lat, lon))
    load(all_rows)
    print(f"{datetime.now():%Y-%m-%d %H:%M} Loaded {len(all_rows)} rows into daily_weather")
