# SQL Analysis: Weather in Nairobi and Mombasa

Six questions answered with PostgreSQL, from basic aggregates to window functions and a gaps-and-islands problem. The data is the `daily_weather` table built and kept up to date by my [weather ETL pipeline](../weather-etl/): one row per city per day, **1 Jan 2020 – 6 Dec 2026** (2,532 days per city).

| # | Question | SQL techniques |
|---|---|---|
| 1 | [How do the two cities compare?](01_city_overview.sql) | `GROUP BY`, aggregates, `FILTER` |
| 2 | [Which months are wettest?](02_rainy_seasons.sql) | CTE, `EXTRACT`, `CASE WHEN`, pivot with `FILTER` |
| 3 | [Hottest days and coldest nights](03_hottest_days.sql) | `RANK()` window function |
| 4 | [Is each year hotter than the last?](04_year_over_year.sql) | `LAG()`, year-over-year change |
| 5 | [Longest dry spells](05_dry_spells.sql) | Gaps and islands with `ROW_NUMBER()`, chained CTEs |
| 6 | [Wettest 30-day period](06_rolling_rainfall.sql) | Rolling sum with a `RANGE` window frame |

## Key findings

- **Two rainy seasons, clearly visible.** Nairobi peaks in April (180 mm) and November (118 mm), with a dry July (19 mm).
- **The coast runs on a different calendar.** Mombasa's long rains continue into June (115 mm), so the standard Mar–May season fits Nairobi better than Mombasa.
- **Highs rose for four years in a row.** Nairobi's average daily high went from 24.0°C (2020) to 26.0°C (2024), then eased in 2025.
- **Rainfall swings between extremes.** Nairobi went 48 days without meaningful rain in early 2023, while in April–May 2020 Mombasa received 729 mm in 30 days, more than half a normal year.

## Results

### 1. City overview

| city | days | avg_high_c | avg_low_c | record_high_c | record_low_c | avg_rain_per_year_mm | pct_rainy_days |
|---|---|---|---|---|---|---|---|
| Mombasa | 2532 | 28.8 | 24.3 | 34.6 | 21.0 | 1326 | 66.9 |
| Nairobi | 2532 | 25.2 | 14.3 | 31.4 | 8.6 | 860 | 44.0 |

Nairobi's day–night range (about 11°C) is more than double Mombasa's (4.5°C): altitude cools Nairobi's nights, while the sea keeps Mombasa's warm. Yearly rain is calculated as average daily rain × 365.25, so the unfinished 2026 doesn't lower the figure.

### 2. Average rain per month (mm)

| month | season | Nairobi | Mombasa |
|---|---|---|---|
| 1 | Dry season | 65 | 51 |
| 2 | Dry season | 61 | 39 |
| 3 | Long rains | 110 | 112 |
| 4 | Long rains | **180** | **279** |
| 5 | Long rains | 95 | 167 |
| 6 | Dry season | 30 | 115 |
| 7 | Dry season | **19** | 86 |
| 8 | Dry season | 32 | 63 |
| 9 | Dry season | 32 | 70 |
| 10 | Short rains | 53 | 89 |
| 11 | Short rains | 118 | 123 |
| 12 | Short rains | 63 | 137 |

Monthly totals are calculated first, then averaged across years. Only complete months are included.

### 3. Hottest days

| city | rank | date | temp_max_c |
|---|---|---|---|
| Mombasa | 1 | 2025-03-10 | 34.6 |
| Mombasa | 2 | 2025-02-26 | 34.4 |
| Mombasa | 3 | 2025-02-25 | 33.8 |
| Nairobi | 1 | 2026-01-25 | 31.4 |
| Nairobi | 2 | 2025-03-07 | 31.3 |
| Nairobi | 3 | 2024-02-18, 2025-02-20, 2025-02-28 *(tie)* | 31.1 |

All of the top-5 hot days fall in January–March, just before the long rains, and 9 of 10 are from 2025–2026. The coldest nights all fall in July–September; Nairobi's record low is 8.6°C on 2021-08-27. `RANK()` keeps tied days instead of dropping one at random.

### 4. Average daily high by year

| year | Nairobi | change | Mombasa | change |
|---|---|---|---|---|
| 2020 | 23.96 | – | 28.38 | – |
| 2021 | 24.60 | +0.64 | 28.15 | −0.23 |
| 2022 | 25.03 | +0.43 | 28.25 | +0.10 |
| 2023 | 25.71 | +0.68 | 28.67 | +0.42 |
| 2024 | 26.01 | +0.30 | 29.36 | +0.69 |
| 2025 | 25.55 | −0.46 | 29.26 | −0.10 |

A warming pattern over 2020–2024 in this data. Six years is too short to show a long-term trend: wetter, cloudier years also have cooler highs.

### 5. Longest dry spells (consecutive days under 1 mm)

| city | rank | start | end | days |
|---|---|---|---|---|
| Nairobi | 1 | 2023-01-10 | 2023-02-26 | **48** |
| Nairobi | 2 | 2026-07-12 | 2026-08-17 | 37 |
| Nairobi | 3 | 2022-02-26 / 2023-07-05 | 2022-03-25 / 2023-08-01 | 28 |
| Mombasa | 1 | 2023-01-23 | 2023-02-17 | 26 |
| Mombasa | 2 | 2023-02-23 | 2023-03-13 | 19 |
| Mombasa | 3 | 2022-01-20 | 2022-02-02 | 14 |

Early 2023 was the driest stretch in both cities, matching the 2020–2023 East Africa drought. Mombasa's top two spells are only five days apart: one small shower split what was close to a 50-day dry period.

### 6. Wettest 30-day period

| city | window_start | window_end | rain_30d_mm |
|---|---|---|---|
| Mombasa | 2020-04-12 | 2020-05-11 | 729.3 |
| Nairobi | 2020-04-13 | 2020-05-12 | 368.9 |

Both cities peaked within a day of each other, which points to one large weather system rather than local storms. `RANGE` with an interval keeps the window at exactly 30 calendar days even if a day were missing, and only the top window is shown because neighbouring windows overlap the same event.

## Data notes and limitations

- The data comes from the [Open-Meteo](https://open-meteo.com/) weather **model**, not from weather stations. Models tend to count light drizzle as rain, so the share of rainy days (especially Mombasa's 67%) is probably higher than station records would show.
- The season labels follow the standard Kenyan calendar, which suits Nairobi better than the coast.
- Results change slightly as the pipeline adds a new day each morning. The figures above are as of 7 Dec 2026.

- This analysis covers **Nairobi and Mombasa**. The `daily_weather` table has since grown to 14 cities (see the [dashboard](https://data-projects-eight.vercel.app/weather)), so each query filters with `WHERE city IN ('Nairobi', 'Mombasa')`. The queries also run live on the [SQL page](https://data-projects-eight.vercel.app/sql).

## How to run

With the `weather` database from the ETL project in place, open any `.sql` file in pgAdmin's Query Tool and press F5, or run:

```powershell
psql -U postgres -d weather -f 01_city_overview.sql
```
