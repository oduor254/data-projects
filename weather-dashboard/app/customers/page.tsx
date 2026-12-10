import type { Metadata } from 'next'
import report from './rfm-summary.json'
import SegmentChart from './SegmentChart'
import CustomerTabs from './CustomerTabs'

export const metadata: Metadata = {
  title: 'Customer Segmentation (RFM)',
  description: 'RFM segmentation of 5,800+ customers of a UK online retailer, with a recommended action for each segment.',
}

const CODE_URL = 'https://github.com/oduor254/data-projects/tree/main/customer-segmentation'
const DATA_URL = 'https://archive.ics.uci.edu/dataset/502/online+retail+ii'

const pounds = (n: number) => `£${Math.round(n).toLocaleString('en-GB')}`
const millions = (n: number) => (n >= 1e6 ? `£${(n / 1e6).toFixed(1)}M` : `£${Math.round(n / 1e3)}K`)
const count = (n: number) => Math.round(n).toLocaleString('en-GB')
const formatDate = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
const seg = (name: string) => {
  const s = report.segments.find((x) => x.name === name)
  if (!s) throw new Error(`segment ${name} missing from rfm-summary.json`)
  return s
}

const SCORE_ROWS = [
  { key: 'recency', label: 'Recency (days since last order)', format: (lo: number, hi: number) => `${lo}–${hi}` },
  { key: 'frequency', label: 'Frequency (orders)', format: (lo: number, hi: number) => (lo === hi ? `${lo}` : `${lo}–${hi}`) },
  { key: 'monetary', label: 'Monetary (net spend)', format: (lo: number, hi: number) => `${pounds(lo)}–${pounds(hi)}` },
] as const

export default function CustomersPage() {
  const champions = seg('Champions'), loyal = seg('Loyal'), cantLose = seg("Can't lose them")
  const atRisk = seg('At risk'), hibernating = seg('Hibernating'), fresh = seg('New')
  const raw = report.cleaning[0].left, kept = report.cleaning.at(-1)!.left
  const noCustomer = report.cleaning.find((c) => c.rule.startsWith('No customer ID'))!
  const second = report.journey[1], tenth = report.journey.at(-1)!
  const ordinal = ['1st', '2nd', '3rd', '5th', '10th']

  return (
    <main className="page">
      <CustomerTabs active="/customers" />
      <header className="header">
        <div>
          <h1>Customer Segmentation (RFM)</h1>
          <p className="subtitle">
            Which customers drive the business, who is slipping away, and what to do about each group. {count(report.customers)}{' '}
            customers of a UK online gift retailer, {formatDate(report.period[0])} to {formatDate(report.period[1])}.
          </p>
        </div>
      </header>

      <section className="card rfm-intro" aria-label="What RFM means">
        <p><strong>RFM</strong> scores every customer on three things that predict whether they’ll buy again:</p>
        <dl>
          <div><dt><span aria-hidden="true">R</span> Recency</dt><dd>How recently did they last order? Recent buyers are the most likely to buy again.</dd></div>
          <div><dt><span aria-hidden="true">F</span> Frequency</dt><dd>How many separate orders have they placed? Frequent buyers are loyal.</dd></div>
          <div><dt><span aria-hidden="true">M</span> Monetary</dt><dd>How much have they spent, after returns? High spenders are worth the most.</dd></div>
        </dl>
      </section>

      <section className="tiles" aria-label="Headline numbers">
        <Tile label="Customers analysed" value={count(report.customers)} note={`${millions(report.revenue)} net revenue`} />
        <Tile label="Champions’ share of revenue" value={`${champions.pct_revenue}%`} note={`from ${champions.pct_customers}% of customers`} />
        <Tile label="Top 20% of spenders" value={`${report.top20_revenue_pct}%`} note="of all revenue" />
        <Tile label="Revenue at risk" value={millions(atRisk.revenue + cantLose.revenue)} note={`${count(atRisk.customers + cantLose.customers)} lapsed regular buyers`} />
      </section>

      <section className="card">
        <h2>Key findings</h2>
        <ol className="plain-list findings">
          <li><strong>A small group carries the business.</strong> Champions are {champions.pct_customers}% of customers but {champions.pct_revenue}% of revenue. With Loyal customers, {(champions.pct_customers + loyal.pct_customers).toFixed(1)}% of customers bring in {(champions.pct_revenue + loyal.pct_revenue).toFixed(1)}%.</li>
          <li><strong>Start the win-back with {count(cantLose.customers)} customers.</strong> “Can’t lose them” used to order {cantLose.median_orders} times each and spent {millions(cantLose.revenue)} in total, but their typical last order was {cantLose.median_recency_days} days ago. Few enough to call personally.</li>
          <li><strong>A bigger leak sits in “At risk”.</strong> {count(atRisk.customers)} former regulars worth {millions(atRisk.revenue)} haven’t ordered in about a year. A fit for an automated win-back campaign.</li>
          <li><strong>{hibernating.pct_customers}% of customers are hibernating:</strong> one order, over a year ago, {pounds(hibernating.median_spend)} typical spend. Keep marketing spend on them minimal.</li>
          <li><strong>The second order is where most customers are lost.</strong> {(100 - second.pct_of_all).toFixed(1)}% never order again after their first. Those who do take a median {second.median_days_from_previous} days to return, and order more often as they go (every {tenth.median_days_from_previous} days by their 10th order). A follow-up within the first ~2 months is the cheapest win.</li>
          <li><strong>Ten customers bring in {report.top10_revenue_pct}% of revenue.</strong> Losing even one of the top two (about {report.top10[0].pct_revenue}% each) would show in the accounts: they deserve a named account manager.</li>
          <li><strong>Few new customers.</strong> Only {count(fresh.customers)} placed a first order in the last ~3 weeks. The <a href="/customers/retention">retention analysis</a> shows why: new customer numbers fell all year, while retention held steady.</li>
        </ol>
      </section>

      <section className="card">
        <h2>Share of customers vs share of revenue, by segment</h2>
        <p className="note">Segments ordered from best to worst. Where the orange bar is longer than the blue one, the segment is worth more than its size suggests.</p>
        <SegmentChart segments={report.segments} />
      </section>

      <section className="card">
        <h2>Segments and what to do about them</h2>
        <div className="table-scroll table-wide">
          <table>
            <thead>
              <tr>
                <th>Segment</th><th className="num">Customers</th><th className="num">Revenue</th>
                <th className="num">Last order (median days)</th><th className="num">Orders (median)</th><th className="num">Spend (median)</th>
                <th>Recommended action</th>
              </tr>
            </thead>
            <tbody>
              {report.segments.map((s) => (
                <tr key={s.name}>
                  <td><strong>{s.name}</strong></td>
                  <td className="num">{count(s.customers)}</td>
                  <td className="num">{millions(s.revenue)}</td>
                  <td className="num">{s.median_recency_days}</td>
                  <td className="num">{s.median_orders}</td>
                  <td className="num">{pounds(s.median_spend)}</td>
                  <td className="action-col">{s.action}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card">
        <h2>Top 10 customers by net spend</h2>
        <p className="note">Together {report.top10_revenue_pct}% of all revenue. Customer IDs are the dataset’s anonymised numbers.</p>
        <div className="table-scroll table-wide">
          <table>
            <thead>
              <tr>
                <th className="num">#</th><th>Customer</th><th>Country</th><th>Segment</th><th className="num">Orders</th>
                <th className="num">Net spend</th><th className="num">% of revenue</th><th>Customer since</th><th className="num">Last order (days ago)</th>
              </tr>
            </thead>
            <tbody>
              {report.top10.map((c, i) => (
                <tr key={c.customer_id}>
                  <td className="num">{i + 1}</td><td>{c.customer_id}</td><td>{c.country}</td><td>{c.segment}</td>
                  <td className="num">{c.orders}</td><td className="num">{pounds(c.spend)}</td><td className="num">{c.pct_revenue.toFixed(1)}%</td>
                  <td>{formatDate(c.first_order)}</td><td className="num">{c.days_since_last_order}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card">
        <h2>Customer journey: from first order to regular</h2>
        <p className="note">
          How many customers go on to place a 2nd, 3rd, 5th and 10th order, and the median wait before each one. Customers
          already buying when the data starts count from their first order in the data.
        </p>
        <ol className="journey">
          {report.journey.map((step, i) => (
            <li key={step.order}>
              {step.median_days_from_previous !== null && (
                <p className="journey-gap">↓ median {step.median_days_from_previous} days later</p>
              )}
              <div className="journey-row">
                <span className="journey-label">{ordinal[i]} order</span>
                <span className="journey-track"><span className="journey-bar" style={{ width: `${step.pct_of_all}%` }} /></span>
                <span className="journey-value">{count(step.customers)} <span className="note">({step.pct_of_all}%)</span></span>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <div className="two-col">
        <section className="card">
          <h2>How the scores work</h2>
          <p className="note">
            Each customer gets a score from 1 to 5 on Recency, Frequency and Monetary value, by ranking all customers and
            splitting them into fifths (5 = best). Identical customers always share a score. The segment comes from the
            Recency and Frequency scores, using the standard RFM segment map.
          </p>
          <table>
            <thead><tr><th>Score</th>{SCORE_ROWS.map((r) => <th key={r.key} className="num">{r.label}</th>)}</tr></thead>
            <tbody>
              {[5, 4, 3, 2, 1].map((g) => (
                <tr key={g}>
                  <td>{g}</td>
                  {SCORE_ROWS.map((r) => {
                    const [lo, hi] = report.score_ranges[r.key][String(g) as '1']
                    return <td key={r.key} className="num">{r.format(lo, hi)}</td>
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="card">
          <h2>Data cleaning</h2>
          <p className="note">
            From {count(raw)} raw transaction rows to {count(kept)}. Cancellations are kept and subtracted, so spend is
            what customers kept, not what they ordered. {Math.round((100 * noCustomer.removed) / raw)}% of rows have no
            customer ID and can’t be tied to anyone, probably guest checkouts.
          </p>
          <table>
            <thead><tr><th>Rule</th><th className="num">Rows removed</th><th className="num">Rows left</th></tr></thead>
            <tbody>
              {report.cleaning.map((c) => (
                <tr key={c.rule}><td>{c.rule}</td><td className="num">{c.removed ? count(c.removed) : '–'}</td><td className="num">{count(c.left)}</td></tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>

      <footer className="footer">
        <p>
          Data: <a href={DATA_URL}>Online Retail II</a>, UCI Machine Learning Repository (real transactions of a UK online
          retailer). Analysis in Python and pandas. <a href={CODE_URL}>Code on GitHub</a>
        </p>
      </footer>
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
