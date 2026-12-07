import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import type { Metadata } from 'next'
import { db } from '@/lib/db'

export const metadata: Metadata = {
  title: 'SQL Weather Analysis',
  description: 'Six questions about Nairobi and Mombasa answered in PostgreSQL, each run live against the database.',
}

// Built once per deploy: the .sql files live outside this app, so they're read at build time.
// shortcut: results refresh on each deploy, not daily; switch to revalidate if the files move into the app.
export const dynamic = 'force-static'

const SQL_DIR = path.join(process.cwd(), '..', 'sql-weather-analysis')
const CODE_URL = 'https://github.com/oduor254/data-projects/tree/main/sql-weather-analysis'

const TECHNIQUES: Record<string, string> = {
  Q1: 'GROUP BY, aggregates, FILTER',
  Q2: 'CTE, EXTRACT, CASE WHEN, pivot with FILTER',
  Q3a: 'RANK() window function',
  Q3b: 'RANK() window function',
  Q4: 'LAG(), year-over-year change',
  Q5: 'Gaps and islands with ROW_NUMBER(), chained CTEs',
  Q6: 'Rolling sum with a RANGE window frame',
}

type Query = { id: string; title: string; text: string; rows: Record<string, unknown>[] }

async function loadQueries(): Promise<Query[]> {
  const sql = db()
  const files = (await readdir(SQL_DIR)).filter((f) => f.endsWith('.sql')).sort()
  const queries: Query[] = []
  for (const file of files) {
    // one file can hold several statements (Q3a and Q3b); none of them has a ';' inside
    const statements = (await readFile(path.join(SQL_DIR, file), 'utf8'))
      .split(/;\s*(?:\r?\n|$)/).map((s) => s.trim()).filter(Boolean)
    for (const text of statements) {
      const heading = text.match(/^-- (Q\w+): (.+)$/m)
      if (!heading) throw new Error(`${file}: every query needs a "-- Qn: question" first line`)
      queries.push({ id: heading[1], title: heading[2], text, rows: await sql.query(text) })
    }
  }
  return queries
}

const show = (v: unknown) => (v instanceof Date ? v.toISOString().slice(0, 10) : v === null ? '–' : String(v))
const isNumber = (v: unknown) => typeof v === 'number' || (typeof v === 'string' && /^-?\d+(\.\d+)?$/.test(v))

export default async function SqlPage() {
  const queries = await loadQueries()
  const builtOn = new Date().toISOString().slice(0, 10)

  return (
    <main className="page">
      <header className="header">
        <div>
          <h1>SQL Weather Analysis</h1>
          <p className="subtitle">
            Six questions about weather in Nairobi and Mombasa, answered in PostgreSQL. Each query below ran against
            the pipeline’s database when this page was built ({builtOn}); the results are its real output.
          </p>
        </div>
      </header>

      {queries.map((q) => {
        const columns = Object.keys(q.rows[0] ?? {})
        return (
          <section key={q.id} className="card" id={q.id.toLowerCase()}>
            <p className="project-skill">{q.id} · {TECHNIQUES[q.id] ?? 'SQL'}</p>
            <h2>{q.title}</h2>
            <div className="sql-grid">
              <pre className="code"><code>{q.text}</code></pre>
              <div className="table-scroll">
                <table>
                  <thead><tr>{columns.map((c) => <th key={c} className={isNumber(q.rows[0][c]) ? 'num' : undefined}>{c}</th>)}</tr></thead>
                  <tbody>
                    {q.rows.map((r, i) => (
                      <tr key={i}>{columns.map((c) => <td key={c} className={isNumber(r[c]) ? 'num' : undefined}>{show(r[c])}</td>)}</tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )
      })}

      <footer className="footer">
        <p>Key findings and notes are in the <a href={CODE_URL}>project README on GitHub</a>.</p>
      </footer>
    </main>
  )
}
