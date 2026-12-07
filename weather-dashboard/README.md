# World Weather Dashboard: Full-Stack

An interactive dashboard for daily weather in 14 major cities since 2020. The data is loaded every day by my [Python ETL pipeline](../weather-etl/) into a Neon cloud PostgreSQL database. This app adds a backend API and a frontend on top of it.

```mermaid
flowchart LR
    A[Open-Meteo API] --> B[Python ETL<br/>daily schedule]
    B --> C[(Neon<br/>PostgreSQL)]
    C --> D[Next.js API routes<br/>/api/cities · /api/weather]
    D --> E[React dashboard<br/>Vercel]
```

## Features

- **City picker** with stat tiles for the latest day: high, low, rain, and average rain per year.
- **Daily high and low** over the last 12 months, with a hover tooltip.
- **Average rain per month**, showing each city's rainy seasons.
- **All 14 cities ranked** by average daily high. Click a bar to switch city.
- **A data table under every chart**, so no value depends on reading colour.
- **Light and dark mode**, and a layout that works on phones.

## Backend: the API

| Endpoint | Returns |
|---|---|
| `GET /api/cities` | One summary row per city: average high and low, rain per year, date range |
| `GET /api/weather?city=Nairobi` | The last 365 days of daily data, plus average rain per calendar month |

- **SQL runs in the API routes** through Neon's serverless driver. Every value is sent as a **query parameter**, never pasted into the SQL text, so the API is safe from SQL injection.
- **Input is validated:** a missing city returns `400`, and an unknown city returns `404`.
- **Responses are cached** at the CDN for an hour (`s-maxage=3600`). The data changes once a day, so most visits never reach the database.
- **The connection string lives in the `DATABASE_URL` environment variable** and is never in the code.

## Skills shown

- Full-stack Next.js (App Router): route handlers as the backend, React for the frontend
- SQL aggregation, CTEs and parameterised queries against a cloud Postgres
- Data visualisation with Recharts: a colour-blind-safe palette, tooltips, table views, dark mode
- Loading, empty and error states, and responsive layout
- Deployment on Vercel, with secrets in environment variables

## Run it locally

You need Node.js 20+ and the `daily_weather` table in a Postgres database (see the ETL project).

```powershell
npm install
# create .env.local with one line:
# DATABASE_URL=postgresql://...  (Neon's pooled connection string)
npm run dev
```

Open http://localhost:3000.

## Project structure

```
weather-dashboard/
├── app/
│   ├── api/cities/route.ts    GET /api/cities
│   ├── api/weather/route.ts   GET /api/weather?city=...
│   ├── Dashboard.tsx          the page: tiles, charts, tables
│   ├── globals.css            colours (light and dark), layout
│   ├── layout.tsx, page.tsx
│   └── icon.svg
└── lib/db.ts                  database connection and cache headers
```

Data comes from the Open-Meteo weather model, not weather-station records.
