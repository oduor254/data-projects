'use client'

import { useEffect, useState } from 'react'
import {
  Bar, BarChart, CartesianGrid, Cell, LabelList, Line, LineChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'

type CitySummary = {
  city: string
  avg_high_c: number
  avg_low_c: number
  rain_per_year_mm: number
  first_date: string
  last_date: string
}
type Day = { date: string; high: number; low: number; rain: number }
type Month = { month: number; rain_mm: number }
type CityData = { city: string; daily: Day[]; monthly: Month[] }

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const REPO_URL = 'https://github.com/oduor254/data-projects'

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`request to ${url} failed (${response.status})`)
  return response.json()
}

// Dates arrive as 'YYYY-MM-DD'; read them as UTC so no timezone shifts the day.
function formatDate(iso: string, options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { ...options, timeZone: 'UTC' })
}

export default function Dashboard() {
  const [cities, setCities] = useState<CitySummary[] | null>(null)
  const [city, setCity] = useState('Nairobi')
  const [data, setData] = useState<CityData | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchJson<CitySummary[]>('/api/cities').then(setCities).catch((e) => setError(e.message))
  }, [])

  useEffect(() => {
    let cancelled = false // ignore a slow reply for a city the user has already left
    setData(null)
    fetchJson<CityData>(`/api/weather?city=${encodeURIComponent(city)}`)
      .then((d) => { if (!cancelled) setData(d) })
      .catch((e) => { if (!cancelled) setError(e.message) })
    return () => { cancelled = true }
  }, [city])

  const summary = cities?.find((c) => c.city === city)
  const latest = data?.daily.at(-1)
  const monthly = data?.monthly.map((m) => ({ ...m, name: MONTHS[m.month - 1] }))

  return (
    <main className="page">
      <header className="header">
        <div>
          <h1>World Weather Dashboard</h1>
          <p className="subtitle">
            Daily weather for 14 cities since 2020, loaded every morning by a Python ETL pipeline into Postgres.
          </p>
        </div>
        <label className="picker">
          City
          <select value={city} onChange={(e) => setCity(e.target.value)}>
            {(cities ?? [{ city } as CitySummary])
              .map((c) => c.city)
              .sort((a, b) => a.localeCompare(b))
              .map((name) => <option key={name}>{name}</option>)}
          </select>
        </label>
      </header>

      {error && <p role="alert" className="error">Couldn&apos;t load the data: {error}. Try refreshing the page.</p>}

      <section className="tiles" aria-label={`Latest conditions in ${city}`}>
        <Tile label={latest ? `High on ${formatDate(latest.date)}` : 'Latest high'} value={latest ? `${latest.high}°C` : '–'} />
        <Tile label={latest ? `Low on ${formatDate(latest.date)}` : 'Latest low'} value={latest ? `${latest.low}°C` : '–'} />
        <Tile label="Rain that day" value={latest ? `${latest.rain} mm` : '–'} />
        <Tile label="Average rain per year" value={summary ? `${summary.rain_per_year_mm.toLocaleString('en-GB')} mm` : '–'} />
      </section>

      <section className="card">
        <h2>Daily temperature in {city}, last 12 months</h2>
        <div className="legend" aria-hidden="true">
          <span><i className="key key-high" /> Daily high</span>
          <span><i className="key key-low" /> Daily low</span>
        </div>
        {data ? (
          <>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={data.daily} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
                <CartesianGrid vertical={false} />
                <XAxis
                  dataKey="date" tickLine={false} minTickGap={24}
                  ticks={data.daily.filter((d) => d.date.endsWith('-01')).map((d) => d.date)}
                  tickFormatter={(d: string) => formatDate(d, { month: 'short', year: '2-digit' })}
                />
                {/* fit the data: winter lows in London or Paris go below 0° */}
                <YAxis unit="°" width={40} tickLine={false} axisLine={false} domain={['auto', 'auto']} />
                <Tooltip content={TempTooltip} />
                <Line className="series-high" dataKey="high" name="High" stroke="currentColor" strokeWidth={2}
                  dot={false} activeDot={{ r: 5, className: 'dot-high' }} isAnimationActive={false} />
                <Line className="series-low" dataKey="low" name="Low" stroke="currentColor" strokeWidth={2}
                  dot={false} activeDot={{ r: 5, className: 'dot-low' }} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
            <TableView
              headers={['Date', 'High °C', 'Low °C', 'Rain mm']}
              rows={data.daily.map((d) => [formatDate(d.date), d.high, d.low, d.rain])}
            />
          </>
        ) : <div className="loading">Loading…</div>}
      </section>

      <div className="two-col">
        <section className="card">
          <h2>Average rain per month in {city} (mm)</h2>
          <p className="note">Monthly totals averaged across complete months since 2020.</p>
          {monthly ? (
            <>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={monthly} margin={{ top: 16, right: 8, bottom: 0, left: 0 }}>
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="name" tickLine={false} minTickGap={4} />
                  <YAxis width={40} tickLine={false} axisLine={false} tickCount={4} />
                  <Tooltip content={RainTooltip} />
                  <Bar className="series-rain" dataKey="rain_mm" maxBarSize={24} radius={[4, 4, 0, 0]}
                    isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
              <TableView headers={['Month', 'Rain mm']} rows={monthly.map((m) => [m.name, m.rain_mm])} />
            </>
          ) : <div className="loading">Loading…</div>}
        </section>

        <section className="card">
          <h2>Average daily high, all 14 cities</h2>
          <p className="note">Since 2020. Click a bar to switch city.</p>
          {cities ? (
            <>
              <ResponsiveContainer width="100%" height={cities.length * 26 + 16}>
                <BarChart data={cities} layout="vertical" margin={{ top: 0, right: 40, bottom: 0, left: 0 }}>
                  <XAxis type="number" hide domain={[0, 'dataMax']} />
                  <YAxis type="category" dataKey="city" width={96} tickLine={false} axisLine={false} interval={0} />
                  <Tooltip content={CityTooltip} cursor={false} />
                  <Bar dataKey="avg_high_c" barSize={14} radius={[0, 4, 4, 0]} isAnimationActive={false}
                    className="bar-clickable"
                    onClick={(entry: { payload?: CitySummary }) => entry.payload && setCity(entry.payload.city)}>
                    {cities.map((c) => (
                      <Cell key={c.city} className={c.city === city ? 'bar-selected' : 'bar-muted'} />
                    ))}
                    <LabelList dataKey="avg_high_c" position="right" className="bar-label"
                      formatter={(v: unknown) => `${Number(v).toFixed(1)}°`} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
              <TableView
                headers={['City', 'Avg high °C', 'Avg low °C', 'Rain mm/yr']}
                rows={cities.map((c) => [c.city, c.avg_high_c, c.avg_low_c, c.rain_per_year_mm])}
              />
            </>
          ) : <div className="loading">Loading…</div>}
        </section>
      </div>

      <footer className="footer">
        <p>
          Data: <a href="https://open-meteo.com/">Open-Meteo</a> weather model (not station records).
          Pipeline: Python ETL → Neon Postgres → Next.js API routes → this page.{' '}
          <a href={REPO_URL}>Source code on GitHub</a>
          {summary && <> · Data through {formatDate(summary.last_date)}</>}
        </p>
      </footer>
    </main>
  )
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className="tile">
      <p className="tile-label">{label}</p>
      <p className="tile-value">{value}</p>
    </div>
  )
}

function TableView({ headers, rows }: { headers: string[]; rows: (string | number)[][] }) {
  return (
    <details className="table-view">
      <summary>Show data table</summary>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>{headers.map((h, i) => <th key={h} className={i ? 'num' : undefined}>{h}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((row, r) => (
              <tr key={r}>{row.map((cell, i) => <td key={i} className={i ? 'num' : undefined}>{cell}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  )
}

/* eslint-disable @typescript-eslint/no-explicit-any -- Recharts passes untyped tooltip props */
function TempTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  const day = payload[0].payload as Day
  return (
    <div className="tooltip">
      <p className="tooltip-title">{formatDate(String(label))}</p>
      <p>High {day.high}°C · Low {day.low}°C</p>
      <p>Rain {day.rain} mm</p>
    </div>
  )
}

function RainTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null
  const m = payload[0].payload as Month & { name: string }
  return (
    <div className="tooltip">
      <p className="tooltip-title">{MONTHS[m.month - 1]}</p>
      <p>{m.rain_mm} mm on average</p>
    </div>
  )
}

function CityTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null
  const c = payload[0].payload as CitySummary
  return (
    <div className="tooltip">
      <p className="tooltip-title">{c.city}</p>
      <p>Avg high {c.avg_high_c}°C · Avg low {c.avg_low_c}°C</p>
      <p>{c.rain_per_year_mm.toLocaleString('en-GB')} mm rain per year</p>
    </div>
  )
}
