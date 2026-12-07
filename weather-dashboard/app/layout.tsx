import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'World Weather Dashboard',
  description: 'Live conditions and daily weather history for 14 major cities, from a Python ETL pipeline into Neon Postgres.',
}

// Apply the saved theme before the first paint, so the page never flashes the wrong colors.
const applySavedTheme = `try{var t=localStorage.getItem('theme');if(t)document.documentElement.dataset.theme=t}catch(e){}`

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: applySavedTheme }} />
      </head>
      <body>{children}</body>
    </html>
  )
}
