# Data Analytics Projects

Small, focused projects, one for each core data analytics skill. The first three are connected: a pipeline collects real data, SQL analyses it, and a full-stack dashboard puts it online. The customer segmentation project applies Python and pandas to a business question on real retail transactions.

**Live site: https://data-projects-eight.vercel.app/**: every project has its own page, with live data from the database.

| Project | Skill | Summary |
|---|---|---|
| [Weather ETL Pipeline](weather-etl/) | Python, REST APIs, PostgreSQL, scheduling | Pulls daily weather for 14 major cities from a public API, cleans it, and loads it into local and cloud PostgreSQL every day. 35,000+ rows since 2020. [Project page](https://data-projects-eight.vercel.app/etl) |
| [SQL Weather Analysis](sql-weather-analysis/) | SQL | Six questions answered on that data, from aggregates to window functions and a gaps-and-islands query. [Queries and live results](https://data-projects-eight.vercel.app/sql) |
| [World Weather Dashboard](weather-dashboard/) | Full-stack: Next.js, API design, Postgres, Vercel | Live conditions plus history for all 14 cities, with five themes. [Live demo](https://data-projects-eight.vercel.app/weather) |
| [Customer Segmentation, Retention, Churn and A/B Testing](customer-segmentation/) | Python, pandas, SQL, scikit-learn, SciPy, customer analytics | Segments 5,800+ real customers of a UK online retailer with RFM (14% of customers bring in 52% of revenue), tracks monthly cohorts in SQL (new customers fell 54% while retention held steady), and predicts churn (AUC 0.79) with a recovery plan, and analyses a 290,000-user landing-page A/B test (no winner: keep the old page). [Segmentation](https://data-projects-eight.vercel.app/customers) · [Retention](https://data-projects-eight.vercel.app/customers/retention) · [Churn](https://data-projects-eight.vercel.app/customers/churn) · [A/B test](https://data-projects-eight.vercel.app/customers/abtest) |

## How it fits together

```mermaid
flowchart LR
    A[Open-Meteo API] --> B[weather-etl<br/>Python, daily]
    B --> C[(PostgreSQL<br/>local + Neon cloud)]
    C --> D[sql-weather-analysis<br/>SQL in pgAdmin]
    C --> E[weather-dashboard<br/>Next.js API]
    A -->|live| E
    E --> F[Dashboard on Vercel]
```

## Tech stack

| Area | Tools |
|---|---|
| Data collection | Python, `requests`, REST APIs, JSON |
| Storage | PostgreSQL 18 (local), Neon (cloud Postgres) |
| Analysis | SQL: CTEs, window functions (`RANK`, `LAG`, rolling sums), gaps and islands, cohort analysis; Python: pandas, RFM segmentation, scikit-learn churn model, A/B testing (z-test, power) |
| Automation | GitHub Actions workflow, Windows Task Scheduler |
| Backend | Next.js API routes, parameterised SQL, CDN caching |
| Frontend | React, TypeScript, Recharts, CSS themes |
| Deployment | Vercel, GitHub |

## Practices used throughout

- **Credentials never in code:** `.env` files are ignored by Git, and secrets are kept in GitHub and Vercel's encrypted settings.
- **Idempotent loads:** re-running the pipeline never duplicates data.
- **Tested before loading:** a unit test runs before each scheduled load.
- **Honest data notes:** every project states the limits of its data, such as model data versus weather stations, and periods too short to show trends.

## Repository layout

```
data-projects/
├── .github/workflows/      daily ETL schedule (GitHub Actions)
├── weather-etl/            Python pipeline: extract, transform, load
├── sql-weather-analysis/   six analysis queries and their findings
├── weather-dashboard/      Next.js site: project hub, dashboard and a page per project
└── customer-segmentation/  RFM customer segmentation in Python and pandas
```
