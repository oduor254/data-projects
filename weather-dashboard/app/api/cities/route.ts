import { db, CACHE_HEADERS } from '@/lib/db'

// GET /api/cities -> one summary row per city, hottest first
export async function GET() {
  const rows = await db()`
    SELECT
      city,
      ROUND(AVG(temp_max_c), 1)::float8          AS avg_high_c,
      ROUND(AVG(temp_min_c), 1)::float8          AS avg_low_c,
      ROUND(AVG(precipitation_mm) * 365.25)::int AS rain_per_year_mm,
      to_char(MIN(date), 'YYYY-MM-DD')           AS first_date,
      to_char(MAX(date), 'YYYY-MM-DD')           AS last_date
    FROM daily_weather
    GROUP BY city
    ORDER BY avg_high_c DESC`
  return Response.json(rows, { headers: CACHE_HEADERS })
}
