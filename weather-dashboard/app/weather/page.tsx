import type { Metadata } from 'next'
import Dashboard from '../Dashboard'

export const metadata: Metadata = {
  title: 'World Weather Dashboard',
  description: 'Live conditions and daily weather history for 14 major cities, from a Python ETL pipeline into Neon Postgres.',
}

export default function Page() {
  return <Dashboard />
}
