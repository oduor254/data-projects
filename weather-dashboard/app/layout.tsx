import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'World Weather Dashboard',
  description: 'Daily weather for 14 major cities, loaded by a Python ETL pipeline into Neon Postgres.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
