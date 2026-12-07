import type { Metadata } from 'next'
import { runSqlFile, ymd } from '@/lib/sqlFiles'
import CustomerTabs from '../CustomerTabs'
import { CurveChart, NewCustomersChart } from './RetentionCharts'

export const metadata: Metadata = {
  title: 'Customer Retention (Cohorts)',
  description: 'Cohort retention analysis in SQL: how many new customers come back, month by month, and whether that changed.',
}

// Built once per deploy, like the SQL page: the queries live in ../customer-segmentation/sql.
export const dynamic = 'force-static'

const FOLDER = 'customer-segmentation/sql'
const FILES = ['01_cohort_retention.sql', '02_new_customers.sql', '03_retention_curve.sql', '04_cohort_revenue.sql']
const CODE_URL = 'https://github.com/oduor254/data-projects/tree/main/customer-segmentation/sql'
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
// Heatmap shade bands, light to dark: under 15%, 15-25%, 25-35%, 35%+
const BANDS = [0, 15, 25, 35]
const band = (pct: number) => BANDS.findLastIndex((min) => pct >= min)

const num = (v: unknown) => (v === null ? null : Number(v))
const monthLabel = (iso: string) => `${MONTHS[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`
const addMonths = (iso: string, n: number) => {
  const total = Number(iso.slice(0, 4)) * 12 + Number(iso.slice(5, 7)) - 1 + n
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, '0')}-01`
}

export default async function RetentionPage() {
  const [q1, q2, q3, q4] = await Promise.all(FILES.map((f) => runSqlFile(FOLDER, f)))

  // the two data traps, as flagged by Q2's note column (computed in SQL from the data_limits view)
  const existingCohort = ymd(q2.rows.find((r) => r.note === 'existing customers, not new')?.month)
  const partialMonth = ymd(q2.rows.find((r) => r.note === 'partial month')?.month)

  // Q1 -> heatmap grid
  const cohorts = [...new Set(q1.rows.map((r) => ymd(r.cohort_month)))]
  const maxMonth = Math.max(...q1.rows.map((r) => Number(r.month_number)))
  const cell = new Map(q1.rows.map((r) => [`${ymd(r.cohort_month)}|${r.month_number}`, Number(r.retention_pct)]))
  const size = new Map(q1.rows.filter((r) => Number(r.month_number) === 0).map((r) => [ymd(r.cohort_month), Number(r.cohort_size)]))

  // Q2 -> new customers by calendar month, 2010 vs 2011 (the partial month is left out)
  const newBy = new Map(q2.rows.map((r) => [ymd(r.month), Number(r.new_customers)]))
  const newCustomers = MONTHS.map((m, i) => {
    const key = (y: number) => `${y}-${String(i + 1).padStart(2, '0')}-01`
    return { month: m, y2010: newBy.get(key(2010)) ?? null, y2011: key(2011) === partialMonth ? null : newBy.get(key(2011)) ?? null }
  })
  const compared = q2.rows.filter((r) => r.change_pct !== null)
  const new2011 = compared.reduce((s, r) => s + Number(r.new_customers), 0)
  const new2010 = compared.reduce((s, r) => s + Number(r.same_month_last_year), 0)
  const firstCompared = monthLabel(ymd(compared[0].month)).split(' ')[0]
  const lastCompared = monthLabel(ymd(compared.at(-1)!.month)).split(' ')[0]

  // Q3, Q4 -> curves
  const curve = q3.rows.map((r) => ({ month: Number(r.month_number), y2010: num(r.cohorts_2010_pct), y2011: num(r.cohorts_2011_pct) }))
  const spend = q4.rows.map((r) => ({ month: Number(r.month_number), y2010: num(r.spend_per_customer_2010), y2011: num(r.spend_per_customer_2011) }))
  const at = <T,>(rows: T[], m: number) => rows.find((r) => (r as { month: number }).month === m)!
  const m1 = at(curve, 1), m12 = at(curve, 12), s6 = at(spend, 6), s12 = at(spend, 12)

  return (
    <main className="page">
      <CustomerTabs active="/customers/retention" />
      <header className="header">
        <div>
          <h1>Customer Retention (Cohorts)</h1>
          <p className="subtitle">
            Do new customers come back, and is the business getting better or worse at winning and keeping them?
            Same retailer and cleaned data as the segmentation, analysed in PostgreSQL.
          </p>
        </div>
      </header>

      <section className="card rfm-intro" aria-label="What a cohort is">
        <p>
          A <strong>cohort</strong> is a group of customers who started at the same time: here, everyone whose
          first order fell in the same month. <strong>Retention</strong> is the share of a cohort that orders again
          1, 2, 3… months later. Following cohorts separately shows whether newer customers behave differently from
          older ones, which a single average would hide.
        </p>
      </section>

      <section className="tiles" aria-label="Headline numbers">
        <Tile label={`New customers, ${firstCompared}–${lastCompared} 2011`} value={new2011.toLocaleString('en-GB')}
          note={`−${Math.round((100 * (new2010 - new2011)) / new2010)}% vs ${new2010.toLocaleString('en-GB')} in 2010`} />
        <Tile label="Back the next month" value={`${m1.y2011}%`} note={`2011 cohorts, vs ${m1.y2010}% in 2010`} />
        <Tile label="Still buying after a year" value={`${m12.y2010}%`} note="2010 cohorts, month 12" />
        <Tile label="Spend per new customer" value={`£${s12.y2010?.toLocaleString('en-GB')}`} note={`in their first year (2010); £${s6.y2010?.toLocaleString('en-GB')} by month 6`} />
      </section>

      <section className="card">
        <h2>Key findings</h2>
        <ol className="plain-list findings">
          <li><strong>An acquisition problem, not a retention problem.</strong> The business won {Math.round((100 * (new2010 - new2011)) / new2010)}% fewer new customers in {firstCompared}–{lastCompared} 2011 than a year earlier, but the ones it won came back at least as often ({m1.y2011}% the next month, vs {m1.y2010}%) and spent about the same ({`£${s6.y2011?.toLocaleString('en-GB')} vs £${s6.y2010?.toLocaleString('en-GB')}`} by month 6). The fix is in marketing, not customer service.</li>
          <li><strong>About 1 in 5 new customers keeps ordering.</strong> Around {m1.y2010}–{m1.y2011}% order again the month after their first order, and that share fades only slowly over the year.</li>
          <li><strong>Christmas shapes the year.</strong> Customers of every cohort order most in October–November and least in January–February, as wholesale buyers restock before Christmas. That’s the darker diagonal bands in the heatmap, and why the 2010 curve dips around months 8–11 (early 2011) and recovers at month 12. Customers won in December itself rarely come back.</li>
          <li><strong>This also explains the segmentation.</strong> The small “New” segment there isn’t a December blip: new customer numbers were down all year.</li>
        </ol>
      </section>

      <section className="card">
        <h2>Retention by cohort: % of each month’s new customers who ordered again</h2>
        <p className="note">
          Rows are cohorts (month of first order); columns are months since that first order. The stronger the colour, the more customers kept (see the key).
          The first row (*) is everyone already buying when the data starts, not new customers. Outlined cells fall in{' '}
          {monthLabel(partialMonth)}, which the data only partly covers, so they read low.
        </p>
        <div className="legend" aria-hidden="true">
          {BANDS.map((min, i) => <span key={min}><i className={`swatch heat-${i}`} /> {BANDS[i + 1] ? `${min}–${BANDS[i + 1]}%` : `${min}%+`}</span>)}
        </div>
        <div className="table-scroll heatmap-scroll">
          <table className="heatmap">
            <thead>
              <tr>
                <th>Cohort</th><th className="num">New</th>
                {Array.from({ length: maxMonth }, (_, i) => <th key={i} className="num">{i + 1}</th>)}
              </tr>
            </thead>
            <tbody>
              {cohorts.map((c) => (
                <tr key={c}>
                  <th scope="row">{monthLabel(c)}{c === existingCohort ? '*' : ''}</th>
                  <td className="num">{size.get(c)}</td>
                  {Array.from({ length: maxMonth }, (_, i) => {
                    const pct = cell.get(`${c}|${i + 1}`)
                    const partial = addMonths(c, i + 1) === partialMonth
                    return pct === undefined ? <td key={i} /> : (
                      <td key={i} className={`num heat-${band(pct)}${partial ? ' heat-partial' : ''}`}
                        title={`${monthLabel(c)} cohort, month ${i + 1}: ${pct}%${partial ? ' (partial month)' : ''}`}>
                        {Math.round(pct)}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="two-col">
        <section className="card">
          <h2>New customers per month</h2>
          <p className="note">First orders by calendar month. {monthLabel(partialMonth)} is left out because it is incomplete.</p>
          <NewCustomersChart data={newCustomers} />
        </section>
        <section className="card">
          <h2>Retention curve: % still ordering</h2>
          <p className="note">All cohorts of each year combined. Later 2011 months rest on fewer cohorts, so they’re noisier.</p>
          <CurveChart data={curve} unit="%" />
        </section>
      </div>

      <section className="card">
        <h2>Spend per new customer over time (£, cumulative)</h2>
        <p className="note">Average net spend per customer since their first order, returns subtracted. The 2011 jump at month 10 is a single cohort, so treat it with caution.</p>
        <CurveChart data={spend} unit="" prefix="£" />
      </section>

      <section className="card">
        <h2>The SQL</h2>
        <p className="note">
          All four queries build on a <code>cohort_orders</code> view (each order labelled with its cohort and month number)
          and a <code>data_limits</code> view that computes the two data traps instead of hard-coding dates.{' '}
          <a href={CODE_URL}>All SQL on GitHub</a>
        </p>
        {[q1, q2, q3, q4].map((q, i) => (
          <details key={q.file} className="sql-details">
            <summary>Q{i + 1}: {q.title}</summary>
            <pre className="code"><code>{q.text}</code></pre>
          </details>
        ))}
      </section>
    </main>
  )
}

function Tile({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="tile">
      <p className="tile-label">{label}</p>
      <p className="tile-value">{value}</p>
      {note && <p className="tile-note">{note}</p>}
    </div>
  )
}
