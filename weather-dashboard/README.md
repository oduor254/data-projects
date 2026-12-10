# World Weather Dashboard: Full-Stack

**Live demo: https://data-projects-eight.vercel.app/weather**

This Next.js app is also the portfolio site: the [home page](https://data-projects-eight.vercel.app/) lists every project, and the [ETL](https://data-projects-eight.vercel.app/etl) and [SQL](https://data-projects-eight.vercel.app/sql) projects have pages here too.

An interactive dashboard for 14 major cities that combines **live conditions** (refreshed every few minutes) with **daily history since 2020**. The history is loaded every morning by my [Python ETL pipeline](../weather-etl/) into a Neon cloud PostgreSQL database. This app adds a backend API and a frontend on top.

```mermaid
flowchart LR
    A[Open-Meteo<br/>archive + forecast API] --> B[Python ETL<br/>daily schedule]
    B --> C[(Neon<br/>PostgreSQL)]
    C --> D[Next.js API<br/>/api/cities · /api/weather]
    A -->|live, every 15 min| E[Next.js API<br/>/api/current]
    D --> F[React dashboard<br/>on Vercel]
    E --> F
```

**History comes from my own database; "now" comes straight from the live API.** History is queried with SQL, while current conditions change too often to be worth storing.

## Features

| Feature | Details |
|---|---|
| **Live conditions** | Temperature, feels-like, humidity, wind, rain and a weather icon for every city, shown in each city's local time. The page refreshes them every 10 minutes while open. |
| **What to wear and take** | Clothing and packing suggestions from the live conditions: an umbrella or rain jacket, sunglasses and sunscreen, water, a windproof layer, plus warnings for storms and extreme heat or cold. Based on the *feels-like* temperature, weather code, wind and humidity. The rules live in [`lib/advice.ts`](lib/advice.ts) and have unit tests. |
| **All cities view** | Choose *All cities* to see live cards for all 14 cities at once. Click a card to open that city. |
| **City view** | Live tiles, then the daily high and low for the last 12 months (faint daily lines with bold 30-day average trendlines on top, so the seasonal pattern shows through the day-to-day noise), average rain per month (the rainy seasons; bars are shaded light to dark blue by fixed rain bands, so a shade means the same amount in every city), and where the city ranks among all 14. |
| **Themes** | One button cycles through System → Light → Dark → Sky (frosted glass on a daytime sky) → Midnight (dark glass): keep clicking until you land on the one you like. The choice is remembered and applied before the page paints, so there's no flash of the wrong theme. |
| **Accessible charts** | Colour-blind-safe palette (validated for every theme), a hover tooltip on every chart, and a *Show data table* option under every chart, so no value depends on colour alone. |
| **Responsive** | Works on phones: tiles and city cards reflow into two columns. |

## Backend: the API

| Endpoint | Source | Returns | Cached for |
|---|---|---|---|
| `GET /api/cities` | Neon Postgres | One summary row per city: average high and low, rain per year, date range | 1 hour |
| `GET /api/weather?city=Nairobi` | Neon Postgres | The last 365 days of daily data, plus average rain per calendar month | 1 hour |
| `GET /api/current` | Open-Meteo (live) | Current conditions for all 14 cities, fetched in **one** upstream request | 10 minutes |

- **Safe SQL:** every value is sent as a query parameter, never pasted into the SQL text, so the API is protected from SQL injection.
- **Input validation:** a missing city returns `400`, and an unknown city returns `404`. If the live weather service is down, `/api/current` returns `502` and the page shows an error message instead of breaking.
- **Caching:** responses are cached at Vercel's CDN. The history changes once a day and the live data every 15 minutes, so most visits never reach the database or the weather service. This also keeps usage within Open-Meteo's free limits.
- **Secrets:** the database connection string lives only in the `DATABASE_URL` environment variable, in Vercel and in a local `.env.local` that is never committed.

## Skills shown

- **Full-stack Next.js (App Router):** route handlers as the backend, a React client component as the frontend
- **SQL against cloud Postgres:** aggregation, CTEs and parameterised queries through Neon's serverless driver
- **API integration:** calling a third-party API for many locations in one request, and mapping WMO weather codes to labels and icons
- **Turning data into decisions:** rule-based clothing advice from live conditions, unit-tested with Node's built-in test runner
- **Data visualisation with Recharts:** palette validated for colour blindness, tooltips, table views
- **Theming with CSS custom properties,** including glass effects, plus loading, error and empty states
- **Deployment on Vercel,** with secrets in environment variables

## Run it locally

You need Node.js 20+ and the `daily_weather` table in a Postgres database (see the [ETL project](../weather-etl/)).

```powershell
npm install
# create .env.local with one line:
# DATABASE_URL=postgresql://...   (Neon: Connect -> pooled connection string)
npm run dev
npm test        # unit tests for the clothing advice rules
```

Open http://localhost:3000. The live conditions need no setup, because Open-Meteo needs no API key.

## Project structure

```
weather-dashboard/
├── app/
│   ├── api/cities/route.ts    GET /api/cities         (Postgres)
│   ├── api/weather/route.ts   GET /api/weather?city=  (Postgres)
│   ├── api/current/route.ts   GET /api/current        (live, Open-Meteo)
│   ├── page.tsx               /         project hub, one card per project
│   ├── weather/page.tsx       /weather  the dashboard
│   ├── etl/page.tsx           /etl      the pipeline, with live database stats
│   ├── sql/page.tsx           /sql      runs ../sql-weather-analysis/*.sql at build time, shows code + results
│   ├── customers/             /customers  RFM segments; reads rfm-summary.json written by ../customer-segmentation/report.py
│   ├── customers/retention/   /customers/retention  runs ../customer-segmentation/sql/*.sql at build time, cohort heatmap
│   ├── customers/churn/       /customers/churn  churn model results and recovery plan; reads churn-summary.json from ../customer-segmentation/churn_plan.py
│   ├── customers/abtest/      /customers/abtest  landing-page A/B test; reads abtest-summary.json from ../customer-segmentation/abtest.py
│   ├── Dashboard.tsx          the dashboard: views, tiles, charts, tables
│   ├── ThemeButton.tsx        click to cycle through the five themes
│   ├── globals.css            the five themes and the layout
│   ├── layout.tsx             top bar on every page; applies the saved theme before first paint
│   └── icon.svg
└── lib/
    ├── db.ts                  database connection and cache headers
    ├── cities.ts              city names and coordinates
    ├── conditions.ts          WMO weather code -> label and icon
    ├── advice.ts              what to wear and take, from live conditions
    ├── advice.test.ts         unit tests for the advice rules
    ├── trend.ts               centred moving average for the trendlines
    └── trend.test.ts          unit tests for the moving average
```

Data comes from the Open-Meteo weather model, not weather-station records.
