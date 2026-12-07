import type { Metadata } from 'next'
import { db } from '@/lib/db'

export const metadata: Metadata = {
  title: 'Weather ETL Pipeline',
  description: 'A Python pipeline that loads daily weather for 14 cities from the Open-Meteo API into Postgres.',
}

// Re-read the stats from the database at most once an hour.
export const revalidate = 3600

const CODE_URL = 'https://github.com/oduor254/data-projects/tree/main/weather-etl'

const STEPS = [
  {
    title: 'Extract', file: 'extract()',
    text: 'Sends one GET request per city to the Open-Meteo forecast API for the last 7 days of daily high, low and rainfall, in each city’s own time zone. Fails loudly on HTTP errors and has a timeout, so a broken API never hangs the job.',
  },
  {
    title: 'Transform', file: 'transform()',
    text: 'The API returns parallel lists (all dates, all highs, all lows). The pipeline zips them into one row per city per day and keeps only the fields the analysis needs.',
  },
  {
    title: 'Load', file: 'load()',
    text: 'Writes every row in one transaction with an upsert (INSERT … ON CONFLICT DO UPDATE), so re-running the pipeline updates rows instead of duplicating them. Values are passed as parameters, never pasted into the SQL.',
  },
]

export default async function EtlPage() {
  const sql = db()
  const [stats] = await sql`
    SELECT
      COUNT(*)::int                                                      AS rows,
      COUNT(DISTINCT city)::int                                          AS cities,
      to_char(MIN(date), 'FMDD Mon YYYY')                                  AS first_date,
      to_char(MAX(date), 'FMDD Mon YYYY')                                  AS last_date,
      to_char(MAX(loaded_at) AT TIME ZONE 'UTC', 'FMDD Mon YYYY, HH24:MI') AS last_run
    FROM daily_weather`
  const latest = await sql`
    SELECT city, to_char(date, 'YYYY-MM-DD') AS date,
           temp_max_c::float8 AS high, temp_min_c::float8 AS low, precipitation_mm::float8 AS rain
    FROM daily_weather
    WHERE date = (SELECT MAX(date) FROM daily_weather)
    ORDER BY city`

  return (
    <main className="page">
      <header className="header">
        <div>
          <h1>Weather ETL Pipeline</h1>
          <p className="subtitle">
            A Python pipeline that pulls daily weather for 14 cities from a real API and loads it into
            PostgreSQL every morning. It feeds the SQL analysis and the dashboard on this site.
          </p>
        </div>
      </header>

      <section className="tiles" aria-label="Live database stats">
        <Tile label="Rows in the table" value={stats.rows.toLocaleString('en-GB')} />
        <Tile label="Cities" value={String(stats.cities)} />
        <Tile label="Data from" value={stats.first_date} note={`to ${stats.last_date}`} />
        <Tile label="Last pipeline run" value={stats.last_run.split(', ')[0]} note={`${stats.last_run.split(', ')[1]} UTC`} />
      </section>
      <p className="note live-note">Read live from the Neon Postgres database, refreshed hourly.</p>

      <section className="card">
        <h2>How it works</h2>
        <p className="flow" aria-label="Open-Meteo API, then Python, then PostgreSQL">
          <span>Open-Meteo API</span> → <span>Python: extract, transform, load</span> → <span>PostgreSQL (Neon)</span>
        </p>
        <div className="steps">
          {STEPS.map((s, i) => (
            <div key={s.title}>
              <h3>{i + 1}. {s.title} <code>{s.file}</code></h3>
              <p>{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="two-col">
        <section className="card">
          <h2>Running and testing</h2>
          <ul className="plain-list">
            <li><strong>Scheduled daily</strong> with Windows Task Scheduler, and a GitHub Actions workflow is ready for running it in the cloud.</li>
            <li><strong>Backfilled</strong> from 1 Jan 2020 with the Open-Meteo archive API, retrying politely when the API rate-limits.</li>
            <li><strong>Unit tested</strong>: the transform step is tested without calling the API or the database.</li>
            <li><strong>No secrets in code</strong>: the database address comes from an environment variable.</li>
            <li><strong>One row per city per day</strong>, enforced by the table’s primary key (city, date).</li>
          </ul>
          <p><a href={CODE_URL}>Read the code on GitHub</a></p>
        </section>

        <section className="card">
          <h2>Latest day loaded ({latest[0]?.date})</h2>
          <div>
            <table>
              <thead><tr><th>City</th><th className="num">High °C</th><th className="num">Low °C</th><th className="num">Rain mm</th></tr></thead>
              <tbody>
                {latest.map((r) => (
                  <tr key={r.city}><td>{r.city}</td><td className="num">{r.high}</td><td className="num">{r.low}</td><td className="num">{r.rain}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  )
}

function Tile({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="tile">
      <p className="tile-label">{label}</p>
      <p className="tile-value">{value}</p>
      {note && <p className="tile-note">{note}</p>}
    </div>
  )
}
