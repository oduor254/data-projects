import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { db } from './db'

export type SqlResult = { file: string; title: string; text: string; rows: Record<string, unknown>[] }

// Run a .sql file from one of the project folders next to this app (read at build time).
export async function runSqlFile(folder: string, file: string): Promise<SqlResult> {
  const text = (await readFile(path.join(process.cwd(), '..', folder, file), 'utf8')).trim()
  const title = text.match(/^-- Q\w+: (.+)$/m)?.[1] ?? file
  return { file, title, text, rows: await db().query(text) }
}

// The driver turns a DATE into midnight *local* time, so read it back in local time;
// toISOString() would shift it to the previous day east of UTC.
export function ymd(value: unknown): string {
  if (!(value instanceof Date)) return String(value)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`
}
