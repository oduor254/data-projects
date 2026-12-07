# Weather ETL Pipeline: API → PostgreSQL

A Python pipeline that pulls real daily weather for **14 major cities** (Nairobi, Mombasa, Lagos, Cairo, Johannesburg, London, Paris, New York, São Paulo, Tokyo, Mumbai, Singapore, Dubai and Sydney) from a public API, cleans it, and loads it into PostgreSQL. The cloud copy in Neon feeds the [weather dashboard](../weather-dashboard/).

```mermaid
flowchart LR
    A[Open-Meteo API] -->|HTTP GET, JSON| B[Extract]
    B --> C[Transform<br/>columns → rows, types, drop empty days]
    C --> D[Load<br/>upsert]
    D --> E[(PostgreSQL<br/>daily_weather<br/>local + Neon cloud)]
```

## What it does

| Step | What happens |
|---|---|
| **Extract** | Sends a GET request to the [Open-Meteo API](https://open-meteo.com/) for each city and receives the last 7 completed days as JSON. |
| **Transform** | Converts the API's column lists into one row per city per day, turns date text into real dates, adds the city name, and drops days with no readings. |
| **Load** | Inserts the rows into PostgreSQL inside a transaction. An existing `(city, date)` row is updated, not duplicated, so the pipeline can be re-run safely. |

## Skills shown

- Calling a REST API with Python (`requests`), with timeouts and HTTP error handling
- Parsing and reshaping nested JSON
- Table design in SQL: data types, `NOT NULL`, a composite primary key, an audit column
- Idempotent loading with `INSERT ... ON CONFLICT DO UPDATE`
- Parameterised queries (safe from SQL injection) and transactions with `psycopg`
- Keeping credentials out of code with a `.env` file and environment variables
- Handling API rate limits (HTTP 429) with a bounded retry
- Per-city time zones, so each city's "day" is its own local day
- A unit test for the transform step, run before every scheduled load

## The table

```sql
CREATE TABLE daily_weather (
    city              TEXT          NOT NULL,
    date              DATE          NOT NULL,
    temp_max_c        NUMERIC(4,1),
    temp_min_c        NUMERIC(4,1),
    precipitation_mm  NUMERIC(5,1),
    loaded_at         TIMESTAMPTZ   NOT NULL DEFAULT now(),
    PRIMARY KEY (city, date)
);
```

## Sample query

```sql
SELECT city,
       ROUND(AVG(temp_max_c), 1) AS avg_high_c,
       ROUND(AVG(temp_min_c), 1) AS avg_low_c,
       SUM(precipitation_mm)     AS total_rain_mm
FROM daily_weather
WHERE city IN ('Nairobi', 'Mombasa')
  AND date BETWEEN '2026-11-26' AND '2026-12-02'
GROUP BY city;
```

| city | avg_high_c | avg_low_c | total_rain_mm |
|---|---|---|---|
| Mombasa | 31.7 | 26.3 | 8.2 |
| Nairobi | 26.8 | 16.2 | 8.4 |

*Week of 26 Nov – 2 Dec 2026.*

## Run it yourself

You need Python 3.10+ and PostgreSQL.

```powershell
# 1. Install the libraries
python -m venv .venv
.\.venv\Scripts\activate
pip install -r requirements.txt

# 2. Create the database and table
psql -U postgres -c "CREATE DATABASE weather;"
psql -U postgres -d weather -f schema.sql

# 3. Add your database password
copy .env.example .env      # then edit .env

# 4. Run the test and the pipeline
python test_pipeline.py
python pipeline.py

# 5. Optional: load history from Open-Meteo's archive API
python backfill.py 2020-01-01 2026-12-06
```

## Scheduling

The GitHub Actions workflow [`.github/workflows/weather-etl.yml`](../.github/workflows/weather-etl.yml) is set up to run the test and then the pipeline every day at 05:00 UTC, reading the Neon connection string from an encrypted repository secret. The same code also runs from Windows Task Scheduler against a local database; only the `DATABASE_URL` environment variable changes.

Missed runs catch up automatically, because each run re-fetches the last 7 days and the load is idempotent.

## Project structure

```
weather-etl/
├── pipeline.py        Extract, transform and load
├── backfill.py        One-off historical load (reuses transform and load)
├── test_pipeline.py   Test for the transform step
├── schema.sql         Table definition
├── requirements.txt   Python dependencies
└── .env.example       Settings template (the real .env is not committed)
```
