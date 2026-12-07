import { db, CACHE_HEADERS } from '@/lib/db'

// GET /api/weather?city=Nairobi -> last 365 days + average rain per calendar month
export async function GET(request: Request) {
  const city = new URL(request.url).searchParams.get('city')
  if (!city || city.length > 60) {
    return Response.json({ error: 'Query parameter "city" is required' }, { status: 400 })
  }

  const sql = db()
  // ${city} becomes a query parameter, never pasted into the SQL text (no SQL injection)
  const [daily, monthly] = await Promise.all([
    sql`
      SELECT
        to_char(date, 'YYYY-MM-DD') AS date,
        temp_max_c::float8          AS high,
        temp_min_c::float8          AS low,
        precipitation_mm::float8    AS rain
      FROM daily_weather
      WHERE city = ${city}
        AND date > (SELECT MAX(date) FROM daily_weather WHERE city = ${city}) - 365
      ORDER BY date`,
    sql`
      WITH monthly AS (
        SELECT EXTRACT(YEAR FROM date) AS year, EXTRACT(MONTH FROM date) AS month,
               SUM(precipitation_mm) AS rain_mm
        FROM daily_weather
        WHERE city = ${city} AND date < date_trunc('month', CURRENT_DATE)  -- complete months only
        GROUP BY year, month
      )
      SELECT month::int AS month, ROUND(AVG(rain_mm))::int AS rain_mm
      FROM monthly
      GROUP BY month
      ORDER BY month`,
  ])

  if (daily.length === 0) {
    return Response.json({ error: `No data for city "${city}"` }, { status: 404 })
  }
  return Response.json({ city, daily, monthly }, { headers: CACHE_HEADERS })
}
