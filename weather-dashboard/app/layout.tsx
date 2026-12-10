import type { Metadata } from 'next'
import Link from 'next/link'
import StickyOffset from './StickyOffset'
import ThemeButton from './ThemeButton'
import './globals.css'

export const metadata: Metadata = {
  title: { default: 'Data Projects', template: '%s | Data Projects' },
  description: 'Data analytics portfolio: a Python ETL pipeline, SQL analysis, a full-stack weather dashboard and customer segmentation, all on real data.',
}

// Apply the saved theme before the first paint, so the page never flashes the wrong colors.
const applySavedTheme = `try{var t=localStorage.getItem('theme');if(t)document.documentElement.dataset.theme=t}catch(e){}`

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: applySavedTheme }} />
      </head>
      <body>
        <nav className="topbar" aria-label="Projects">
          <Link href="/" className="topbar-home">Data Projects</Link>
          <div className="topbar-links">
            <Link href="/etl">ETL pipeline</Link>
            <Link href="/sql">SQL analysis</Link>
            <Link href="/weather">Weather dashboard</Link>
            <Link href="/customers">Customer segments</Link>
          </div>
          <ThemeButton />
        </nav>
        <StickyOffset />
        {children}
      </body>
    </html>
  )
}
