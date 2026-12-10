import type { Metadata } from 'next'
import CustomerTabs from '../CustomerTabs'
import RunningChart from './RunningChart'
import ab from './abtest-summary.json'

export const metadata: Metadata = {
  title: 'A/B Test: New Landing Page',
  description: 'Did a new landing page convert more visitors than the old one? Cleaning, checks, significance and a decision.',
}

const CODE_URL = 'https://github.com/oduor254/data-projects/tree/main/customer-segmentation'
const count = (n: number) => n.toLocaleString('en-GB')
const signed = (v: number, digits = 2) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(digits)}`
const formatDate = (iso: string) => new Date(`${iso}T00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
const COUNTRY: Record<string, string> = { CA: 'Canada', UK: 'United Kingdom', US: 'United States' }

export default function AbTestPage() {
  const o = ab.overall
  const rows = [{ ...o, label: 'All users' }, ...ab.countries.map((c) => ({ ...c, label: COUNTRY[c.label] ?? c.label }))]
  const reach = Math.max(...rows.flatMap((r) => [Math.abs(r.low_pp), Math.abs(r.high_pp)]))
  const at = (v: number) => `${50 + (50 * v) / reach}%` // position on a scale centred on zero
  const removed = ab.cleaning[1].rows + ab.cleaning[2].rows
  const minP = Math.min(...ab.running.map((d) => d.p))
  const swing = ab.running.reduce((a, d) => (d.diff_pp < a.diff_pp ? d : a))
  const times = Math.round(ab.users_for_0_1pp / Math.min(ab.users.control, ab.users.treatment))

  return (
    <main className="page">
      <CustomerTabs active="/customers/abtest" />
      <header className="header">
        <div>
          <h1>A/B Test: Does the New Landing Page Sell More?</h1>
          <p className="subtitle">
            An online shop showed half its visitors a redesigned landing page and kept the old one for the rest. Did more
            of them buy? Analysis in Python (pandas, SciPy) on {count(ab.users.control + ab.users.treatment)} real users.
          </p>
        </div>
      </header>

      <section className="card rfm-intro" aria-label="How the test worked">
        <dl>
          <div><dt>Question</dt><dd>Does the new page get a higher share of visitors to buy (the <strong>conversion rate</strong>)?</dd></div>
          <div><dt>Groups</dt><dd><strong>Control</strong> saw the old page, <strong>treatment</strong> the new one. Each visitor was assigned at random, so the only systematic difference between the groups is the page.</dd></div>
          <div><dt>Rule</dt><dd>Launch only if the new page wins clearly: <strong>p-value under {ab.alpha}</strong>, i.e. under a 5% chance of a gap this big if the pages were really equal.</dd></div>
        </dl>
      </section>

      <section className="tiles" aria-label="Headline numbers">
        <Tile label="Old page converts" value={`${o.rate_control.toFixed(2)}%`} note={`${count(o.users_control)} users`} />
        <Tile label="New page converts" value={`${o.rate_treatment.toFixed(2)}%`} note={`${count(o.users_treatment)} users`} />
        <Tile label="Difference" value={`${signed(o.diff_pp)} pp`} note={`95% range ${signed(o.low_pp)} to ${signed(o.high_pp)} pp`} />
        <Tile label="p-value" value={o.p.toFixed(2)} note={`needs under ${ab.alpha} to launch`} />
      </section>

      <section className="card decision">
        <h2>Decision: keep the old page</h2>
        <p>
          The new page converted slightly <em>fewer</em> visitors ({signed(o.relative_pct, 1)}% relative), and the gap is
          well within chance (p = {o.p.toFixed(2)}). The best case in the 95% range is only {signed(o.high_pp)} pp, while the
          test was big enough to catch a real lift of {ab.mde_pp} pp most of the time. So a meaningful improvement is
          unlikely; launching would cost redesign work for no proven gain.
        </p>
      </section>

      <section className="card">
        <h2>Key findings</h2>
        <ol className="plain-list findings">
          <li><strong>The test itself is sound.</strong> The random split came out {count(ab.users.control)} vs {count(ab.users.treatment)}, as even as chance predicts (sample-ratio check p = {ab.srm_p}). A lopsided split would have meant broken assignment and an untrustworthy result.</li>
          <li><strong>No winner.</strong> {o.rate_control.toFixed(2)}% vs {o.rate_treatment.toFixed(2)}%: a difference of {signed(o.diff_pp)} percentage points (pp) that could easily be noise.</li>
          <li><strong>The test had enough users.</strong> With ~{count(Math.min(ab.users.control, ab.users.treatment))} users per group it would detect a true lift of {ab.mde_pp} pp ({ab.mde_relative_pct}% relative) 80% of the time. Smaller lifts can’t be ruled out, but proving a 0.1 pp lift would need about {count(ab.users_for_0_1pp)} users per group, roughly {times}× this test.</li>
          <li><strong>No country behaves differently.</strong> Canada, the UK and the US all show gaps within chance; none comes close to the stricter p &lt; {ab.bonferroni_alpha} needed when testing three countries at once.</li>
          <li><strong>Peeking wouldn’t have fooled anyone here, but watch for it.</strong> The running result never crossed the line (lowest daily p = {minP.toFixed(2)}). Stopping a test the first day it looks significant inflates false wins; fix the size and length up front.</li>
        </ol>
      </section>

      <section className="card">
        <h2>The difference, overall and by country</h2>
        <p className="note">
          New page minus old page, in percentage points. The bar is the 95% range for the true difference, the dot the
          measured one. A range that crosses zero means no clear winner.
        </p>
        <ul className="forest">
          {rows.map((r) => (
            <li key={r.label} className="forest-row">
              <span className="driver-label">{r.label}<span className="forest-sub">{count(r.users_control + r.users_treatment)} users</span></span>
              <span className="forest-track">
                <span className="forest-range" style={{ left: at(r.low_pp), right: `calc(100% - ${at(r.high_pp)})` }} />
                <span className="forest-dot" style={{ left: at(r.diff_pp) }} />
              </span>
              <span className="driver-value">{signed(r.diff_pp)} pp<span className="forest-sub">p = {r.p.toFixed(2)}</span></span>
            </li>
          ))}
        </ul>
        <p className="forest-axis" aria-hidden="true">
          <span>← old page better</span><span>new page better →</span>
        </p>
      </section>

      <section className="card">
        <h2>The result as the test ran</h2>
        <p className="note">
          The estimated difference (new − old, in percentage points) after each day, with its 95% range. As users pile up, the range narrows around
          zero: early swings (like {signed(swing.diff_pp)} pp by {formatDate(swing.day)}) were noise.
        </p>
        <RunningChart data={ab.running} />
      </section>

      <div className="two-col">
        <section className="card">
          <h2>Data cleaning</h2>
          <p className="note">{count(removed)} of {count(ab.cleaning[0].rows)} rows removed ({(100 * removed / ab.cleaning[0].rows).toFixed(1)}%).</p>
          <table>
            <thead><tr><th>Step</th><th className="num">Rows</th></tr></thead>
            <tbody>
              {ab.cleaning.map((c) => (
                <tr key={c.step}><td>{c.step}</td><td className="num">{count(c.rows)}</td></tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="card">
          <h2>What to do next</h2>
          <ul className="plain-list">
            <li><strong>Keep the old page</strong> and drop this redesign.</li>
            <li><strong>Test bolder changes.</strong> Small tweaks produce lifts too small to measure; aim for changes that could plausibly move conversion by {ab.mde_pp} pp or more.</li>
            <li><strong>Fix the assignment bug.</strong> {count(ab.cleaning[1].rows)} users saw the wrong page for their group; the next test should log assignment and page from one place.</li>
            <li><strong>Plan size before starting.</strong> Pick the smallest lift worth having, compute users needed, and don’t stop early.</li>
            <li><strong>Use the same method on the churn plan.</strong> Each recovery action on the <a href="/customers/churn">churn tab</a> should run against a held-back control group, analysed exactly like this.</li>
          </ul>
        </section>
      </div>

      <section className="card">
        <h2>Method and limits</h2>
        <ul className="plain-list">
          <li><strong>Test:</strong> two-proportion z-test, two-sided, 5% significance; 95% range from the unpooled standard error. Minimum detectable effect at 80% power.</li>
          <li><strong>One metric:</strong> conversion on the visit. Revenue per visitor and repeat purchases aren’t in the data, so a page that converts the same but sells bigger baskets would go unnoticed.</li>
          <li><strong>Short window:</strong> {ab.period.days} days ({formatDate(ab.period.start)} to {formatDate(ab.period.end)}), so three full weeks. Long-term effects (or a novelty bump wearing off) can’t be seen.</li>
          <li><strong>Data:</strong> a public teaching dataset from Udacity’s Data Analyst course; the company is not named.</li>
        </ul>
      </section>

      <footer className="footer">
        <p>
          Data: Udacity A/B test dataset (e-commerce landing page). Analysis in Python, pandas and SciPy.{' '}
          <a href={CODE_URL}>Code on GitHub</a>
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
