import { CITIES } from '@/lib/cities'

const FIELDS = 'temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,is_day'

// GET /api/current -> live conditions for every city, from one Open-Meteo request
export async function GET() {
  const params = new URLSearchParams({
    latitude: CITIES.map((c) => c.lat).join(','),
    longitude: CITIES.map((c) => c.lon).join(','),
    current: FIELDS,
    timezone: 'auto', // each city's own local time
  })
  const upstream = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`, { cache: 'no-store' })
  if (!upstream.ok) {
    return Response.json({ error: 'The live weather service is unavailable' }, { status: 502 })
  }
  const locations: { current: Record<string, number | string> }[] = await upstream.json()

  const rows = CITIES.map((c, i) => {
    const now = locations[i].current
    return {
      city: c.name,
      local_time: now.time, // e.g. "2026-12-07T14:15", already in the city's time zone
      temperature_c: now.temperature_2m,
      feels_like_c: now.apparent_temperature,
      humidity_pct: now.relative_humidity_2m,
      precipitation_mm: now.precipitation,
      wind_kmh: now.wind_speed_10m,
      weather_code: now.weather_code,
      is_day: now.is_day === 1,
    }
  })
  // Open-Meteo refreshes every 15 minutes; caching 10 minutes keeps us well inside its free limits.
  return Response.json(rows, { headers: { 'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=300' } })
}
