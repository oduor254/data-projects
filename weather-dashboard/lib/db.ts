import { neon } from '@neondatabase/serverless'

// Neon's HTTP driver: one short request per query, which suits serverless functions.
export function db() {
  const url = process.env.DATABASE_URL
  if (!url) throw new Error('DATABASE_URL is not set')
  return neon(url)
}

// Data changes once a day, so let Vercel's CDN reuse a response for an hour.
export const CACHE_HEADERS = { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' }
