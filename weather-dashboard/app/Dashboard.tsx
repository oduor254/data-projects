'use client'

import { useEffect, useState } from 'react'
import {
  Bar, BarChart, CartesianGrid, Cell, LabelList, Line, LineChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { describeWeather } from '@/lib/conditions'
import { adviseFor } from '@/lib/advice'
import { movingAverage } from '@/lib/trend'

type CitySummary = {
  city: string
  avg_high_c: number
  avg_low_c: number
  rain_per_year_mm: number
  first_date: string
  last_date: string
}
type Current = {
  city: string
  local_time: string
  temperature_c: number
  feels_like_c: number
  humidity_pct: number
  precipitation_mm: number
  wind_kmh: number
  weather_code: number
  is_day: boolean
}
type Day = { date: string; high: number; low: number; rain: number }
type Month = { month: number; rain_mm: number }
type CityData = { city: string; daily: Day[]; monthly: Month[] }

const ALL = 'All cities'
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const REPO_URL = 'https://github.com/oduor254/data-projects'
const LIVE_REFRESH_MS = 10 * 60 * 1000
// Fixed rain bands (mm per month), so a shade means the same amount in every city.
const RAIN_BANDS = [
  { min: 0, label: 'Under 50' },
  { min: 50, label: '50–100' },
  { min: 100, label: '100–200' },
  { min: 200, label: '200+' },
]
const rainBand = (mm: number) => RAIN_BANDS.findLastIndex((b) => mm >= b.min)
const THEMES = [
  { id: 'system', label: 'System', icon: '🖥️' },
  { id: 'light', label: 'Light', icon: '☀️' },
  { id: 'dark', label: 'Dark', icon: '🌑' },
  { id: 'sky', label: 'Sky', icon: '⛅' },
  { id: 'midnight', label: 'Midnight', icon: '🌌' },
]
const TREND_HALF = 15 // days each side, so the trend is a 30-day average

function withTrend(daily: Day[]) {
  const highs = movingAverage(daily.map((d) => d.high), TREND_HALF)
  const lows = movingAverage(daily.map((d) => d.low), TREND_HALF)
  return daily.map((d, i) => ({ ...d, highTrend: highs[i], lowTrend: lows[i] }))
}

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`request to ${url} failed (${response.status})`)
  return response.json()
}

// Dates arrive as 'YYYY-MM-DD'; read them as UTC so no timezone shifts the day.
function formatDate(iso: string, options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { ...options, timeZone: 'UTC' })
}

// '2026-12-07T14:15' (already the city's local time) -> '14:15'
const clockTime = (localIso: string) => localIso.slice(11, 16)

export default function Dashboard() {
  const [cities, setCities] = useState<CitySummary[] | null>(null)
  const [current, setCurrent] = useState<Current[] | null>(null)
  const [city, setCity] = useState('Nairobi')
  const [data, setData] = useState<CityData | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchJson<CitySummary[]>('/api/cities').then(setCities).catch((e) => setError(e.message))
  }, [])

  // Live conditions: load now, then refresh every 10 minutes while the page is open.
  useEffect(() => {
    const load = () => fetchJson<Current[]>('/api/current').then(setCurrent).catch((e) => setError(e.message))
    load()
    const timer = setInterval(load, LIVE_REFRESH_MS)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    if (city === ALL) return
    let cancelled = false // ignore a slow reply for a city the user has already left
    setData(null)
    fetchJson<CityData>(`/api/weather?city=${encodeURIComponent(city)}`)
      .then((d) => { if (!cancelled) setData(d) })
      .catch((e) => { if (!cancelled) setError(e.message) })
    return () => { cancelled = true }
  }, [city])

  const summary = cities?.find((c) => c.city === city)
  const now = current?.find((c) => c.city === city)
  const monthly = data?.monthly.map((m) => ({ ...m, name: MONTHS[m.month - 1] }))
  const cityNames = (cities ?? current ?? []).map((c) => c.city).sort((a, b) => a.localeCompare(b))

  return (
    <main className="page">
      <header className="header">
        <div>
          <h1>World Weather Dashboard</h1>
          <p className="subtitle">
            Live conditions and daily history for 14 cities. History is loaded every morning by a Python ETL
            pipeline into Postgres.
          </p>
        </div>
        <div className="controls">
          <label className="picker">
            City
            <select value={city} onChange={(e) => setCity(e.target.value)}>
              <option>{ALL}</option>
              {(cityNames.length ? cityNames : [city]).filter((n) => n !== ALL)
                .map((name) => <option key={name}>{name}</option>)}
            </select>
          </label>
          <ThemePicker />
        </div>
      </header>

      {error && <p role="alert" className="error">Couldn&apos;t load the data: {error}. Try refreshing the page.</p>}

      {city === ALL ? (
        <>
          <section className="city-grid" aria-label="Live conditions in every city">
            {current ? current.map((c) => {
              const w = describeWeather(c.weather_code, c.is_day)
              const carry = adviseFor(c).carry
              return (
                <button key={c.city} className="city-card" onClick={() => setCity(c.city)}>
                  <span className="city-card-top">
                    <span className="city-name">{c.city}</span>
                    <span className="city-time">{clockTime(c.local_time)}</span>
                  </span>
                  <span className="city-card-main">
                    <span className="city-icon" aria-hidden="true">{w.icon}</span>
                    <span className="city-temp">{Math.round(c.temperature_c)}°C</span>
                  </span>
                  <span className="city-meta">{w.label} · {c.humidity_pct}% · {Math.round(c.wind_kmh)}{' '}km/h</span>
                  <span className="city-carry" title={carry.map((i) => i.text).join(', ')}>
                    <span className="visually-hidden">Take: </span>
                    {carry.map((i) => <span key={i.text} aria-label={i.text} role="img">{i.icon}</span>)}
                  </span>
                </button>
              )
            }) : <div className="loading">Loading live conditions…</div>}
          </section>
          <p className="note live-note">Live conditions update every 15 minutes at the source. Times are each city&apos;s local time. Icons show what to take; click a city for full advice and its history.</p>
          <RankingCard cities={cities} selected={null} onSelect={setCity} />
        </>
      ) : (
        <>
          <section className="tiles" aria-label={`Live conditions in ${city}`}>
            <NowTile now={now} />
            <Tile label="Humidity" value={now ? `${now.humidity_pct}%` : '–'} />
            <Tile label="Wind" value={now ? `${Math.round(now.wind_kmh)} km/h` : '–'} />
            <Tile label="Rain now" value={now ? `${now.precipitation_mm} mm` : '–'}
              note={summary ? `${summary.rain_per_year_mm.toLocaleString('en-GB')} mm in an average year` : undefined} />
          </section>
          <p className="note live-note">
            {now ? `Live: updated ${clockTime(now.local_time)} local time in ${city}, refreshes every 10 minutes.` : 'Loading live conditions…'}
          </p>
          {now && <AdviceCard city={city} now={now} />}

          <section className="card">
            <h2>Daily temperature in {city}, last 12 months</h2>
            <div className="legend" aria-hidden="true">
              <span><i className="key key-high" /> High, 30-day average</span>
              <span><i className="key key-low" /> Low, 30-day average</span>
              <span><i className="key key-daily" /> Daily values (faint)</span>
            </div>
            {data ? (
              <>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={withTrend(data.daily)} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
                    <CartesianGrid vertical={false} />
                    <XAxis
                      dataKey="date" tickLine={false} minTickGap={24}
                      ticks={data.daily.filter((d) => d.date.endsWith('-01')).map((d) => d.date)}
                      tickFormatter={(d: string) => formatDate(d, { month: 'short', year: '2-digit' })}
                    />
                    {/* fit the data: winter lows in London or Paris go below 0° */}
                    <YAxis unit="°" width={40} tickLine={false} axisLine={false} domain={['auto', 'auto']} />
                    <Tooltip content={TempTooltip} />
                    {/* daily values thin and faint underneath, 30-day trend bold on top */}
                    <Line className="series-high daily" dataKey="high" name="High" stroke="currentColor" strokeWidth={1}
                      dot={false} activeDot={{ r: 4, className: 'dot-high' }} isAnimationActive={false} />
                    <Line className="series-low daily" dataKey="low" name="Low" stroke="currentColor" strokeWidth={1}
                      dot={false} activeDot={{ r: 4, className: 'dot-low' }} isAnimationActive={false} />
                    <Line className="series-high" dataKey="highTrend" name="High trend" stroke="currentColor" strokeWidth={2.5}
                      dot={false} activeDot={false} isAnimationActive={false} />
                    <Line className="series-low" dataKey="lowTrend" name="Low trend" stroke="currentColor" strokeWidth={2.5}
                      dot={false} activeDot={false} isAnimationActive={false} />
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
              <div className="legend" aria-hidden="true">
                {RAIN_BANDS.map((b, i) => <span key={b.label}><i className={`swatch rain-${i}`} /> {b.label}</span>)}
                <span>mm</span>
              </div>
              {monthly ? (
                <>
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={monthly} margin={{ top: 16, right: 8, bottom: 0, left: 0 }}>
                      <CartesianGrid vertical={false} />
                      <XAxis dataKey="name" tickLine={false} minTickGap={4} />
                      <YAxis width={40} tickLine={false} axisLine={false} tickCount={5} />
                      <Tooltip content={RainTooltip} />
                      <Bar dataKey="rain_mm" maxBarSize={24} radius={[4, 4, 0, 0]} isAnimationActive={false}>
                        {monthly.map((m) => <Cell key={m.month} className={`rain-${rainBand(m.rain_mm)}`} />)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                  <TableView headers={['Month', 'Rain mm']} rows={monthly.map((m) => [m.name, m.rain_mm])} />
                </>
              ) : <div className="loading">Loading…</div>}
            </section>
            <RankingCard cities={cities} selected={city} onSelect={setCity} />
          </div>
        </>
      )}

      <footer className="footer">
        <p>
          Data: <a href="https://open-meteo.com/">Open-Meteo</a> weather model (not station records).
          History: Python ETL → Neon Postgres → Next.js API. Live: Open-Meteo → Next.js API.{' '}
          <a href={REPO_URL}>Source code on GitHub</a>
          {cities?.[0] && <> · History through {formatDate(cities[0].last_date)}</>}
        </p>
      </footer>
    </main>
  )
}

function ThemePicker() {
  const [theme, setTheme] = useState('system')
  useEffect(() => { setTheme(localStorage.getItem('theme') ?? 'system') }, [])

  const index = Math.max(0, THEMES.findIndex((t) => t.id === theme))
  const current = THEMES[index]

  function next() {
    const nextId = THEMES[(index + 1) % THEMES.length].id
    setTheme(nextId)
    if (nextId === 'system') {
      delete document.documentElement.dataset.theme
      localStorage.removeItem('theme')
    } else {
      document.documentElement.dataset.theme = nextId
      localStorage.setItem('theme', nextId)
    }
  }

  return (
    <div className="picker">
      <span aria-hidden="true">Theme</span>
      <button type="button" className="theme-button" onClick={next}
        aria-label={`Theme: ${current.label}. Click to change`} title="Click to change theme">
        <span aria-hidden="true">{current.icon}</span> {current.label}
      </button>
    </div>
  )
}

function RankingCard({ cities, selected, onSelect }: {
  cities: CitySummary[] | null
  selected: string | null
  onSelect: (city: string) => void
}) {
  return (
    <section className="card">
      <h2>Average daily high, all 14 cities</h2>
      <p className="note">Since 2020. Click a bar to open that city.</p>
      {cities ? (
        <>
          <ResponsiveContainer width="100%" height={cities.length * 26 + 16}>
            <BarChart data={cities} layout="vertical" margin={{ top: 0, right: 40, bottom: 0, left: 0 }}>
              <XAxis type="number" hide domain={[0, 'dataMax']} />
              <YAxis type="category" dataKey="city" width={96} tickLine={false} axisLine={false} interval={0} />
              <Tooltip content={CityTooltip} cursor={false} />
              <Bar dataKey="avg_high_c" barSize={14} radius={[0, 4, 4, 0]} isAnimationActive={false}
                className="bar-clickable"
                onClick={(entry: { payload?: CitySummary }) => entry.payload && onSelect(entry.payload.city)}>
                {cities.map((c) => (
                  <Cell key={c.city} className={selected === null || c.city === selected ? 'bar-selected' : 'bar-muted'} />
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
  )
}

function AdviceCard({ city, now }: { city: string; now: Current }) {
  const { wear, carry, warning } = adviseFor(now)
  const conditions = describeWeather(now.weather_code, now.is_day).label.toLowerCase()
  return (
    <section className="card advice" aria-label={`What to wear and take in ${city}`}>
      <h2>What to wear in {city} right now</h2>
      {warning && <p className="advice-warning"><span aria-hidden="true">⚠️</span> {warning}</p>}
      <div className="advice-grid">
        <div>
          <h3>Wear</h3>
          <p>{wear}</p>
        </div>
        <div>
          <h3>Take with you</h3>
          <ul>
            {carry.map((i) => <li key={i.text}><span aria-hidden="true">{i.icon}</span> {i.text}</li>)}
          </ul>
        </div>
      </div>
      <p className="note">
        Based on feels-like {now.feels_like_c}°C, {conditions}, {Math.round(now.wind_kmh)}{' '}km/h wind
        and {now.humidity_pct}% humidity. Rules of thumb, not a forecast.
      </p>
    </section>
  )
}

function NowTile({ now }: { now?: Current }) {
  const w = now && describeWeather(now.weather_code, now.is_day)
  return (
    <div className="tile">
      <p className="tile-label">Now</p>
      <p className="tile-value">
        {w && <span className="tile-icon" aria-hidden="true">{w.icon}</span>}
        {now ? `${now.temperature_c}°C` : '–'}
      </p>
      {now && w && <p className="tile-note">{w.label} · feels like {now.feels_like_c}°C</p>}
    </div>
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
  const day = payload[0].payload as ReturnType<typeof withTrend>[number]
  return (
    <div className="tooltip">
      <p className="tooltip-title">{formatDate(String(label))}</p>
      <p>High {day.high}°C · Low {day.low}°C</p>
      <p>30-day average: {day.highTrend}°C / {day.lowTrend}°C</p>
      <p>Rain {day.rain} mm</p>
    </div>
  )
}

function RainTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null
  const m = payload[0].payload as Month
  return (
    <div className="tooltip">
      <p className="tooltip-title">{MONTHS[m.month - 1]}</p>
      <p>{m.rain_mm} mm on average ({RAIN_BANDS[rainBand(m.rain_mm)].label} mm band)</p>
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
