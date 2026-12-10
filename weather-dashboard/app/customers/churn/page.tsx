import type { Metadata } from 'next'
import CustomerTabs from '../CustomerTabs'
import churn from './churn-summary.json'

export const metadata: Metadata = {
  title: 'Churn Prediction',
  description: 'Which customers are likely to stop buying, why, and a recovery plan to keep as many as possible.',
}

const CODE_URL = 'https://github.com/oduor254/data-projects/tree/main/customer-segmentation'
const pounds = (n: number) => `£${Math.round(n).toLocaleString('en-GB')}`
const thousands = (n: number) => (n >= 1e6 ? `£${(n / 1e6).toFixed(1)}M` : `£${Math.round(n / 1e3)}K`)
const count = (n: number) => n.toLocaleString('en-GB')
const pct = (x: number) => `${Math.round(100 * x)}%`
const formatDate = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

export default function ChurnPage() {
  const { metrics: m, plan } = churn
  const saved = plan.reduce((s, p) => s + p.revenue_saved, 0)
  const prevented = plan.reduce((s, p) => s + p.churners_prevented, 0)
  const lowBand = churn.risk_bands[0]
  const call = plan.find((p) => p.name === 'Account manager call')!
  const second = plan.find((p) => p.name === 'Second-order offer')!
  const driver = (name: string) => m.drivers.find((d) => d.feature === name)!.odds_ratio
  const maxEffect = Math.max(...m.drivers.map((d) => Math.abs(Math.log(d.odds_ratio))))

  return (
    <main className="page">
      <CustomerTabs active="/customers/churn" />
      <header className="header">
        <div>
          <h1>Churn Prediction and Recovery Plan</h1>
          <p className="subtitle">
            Which customers are likely to stop buying in the next 6 months, why, and what to do about each of them.
            Same retailer as the segmentation; model built in Python with scikit-learn.
          </p>
        </div>
      </header>

      <section className="card rfm-intro" aria-label="What churn means here">
        <p>
          Customers here never formally cancel; they just stop ordering. A customer has <strong>churned</strong> if they
          place <strong>no order for 6 months</strong>, about three times the typical 56-day gap between orders. The model
          learned from history: it looked at every customer as of {formatDate(churn.cutoff)} and at who then went quiet
          for the following 6 months ({pct(m.churn_rate)} did). It now scores every customer active in the past year, as of{' '}
          {formatDate(churn.today)}.
        </p>
      </section>

      <section className="tiles" aria-label="Headline numbers">
        <Tile label="Active customers scored" value={count(churn.active_customers)} note="ordered in the past year" />
        <Tile label="Expected to churn" value={count(churn.expected_churners)}
          note={`${pct(churn.expected_churners / churn.active_customers)} of them, in the next 6 months`} />
        <Tile label="Revenue at risk" value={thousands(churn.revenue_at_risk)} note={`of ${thousands(churn.expected_6m_revenue)} normally spent in 6 months`} />
        <Tile label="Recovery plan could save" value={thousands(saved)} note={`and ~${prevented} customers (assumed success rates)`} />
      </section>

      <section className="card">
        <h2>Key findings</h2>
        <ol className="plain-list findings">
          <li><strong>Engaged customers stay.</strong> The strongest protection is how much a customer already buys: a typical step up in orders cuts the odds of churning by {pct(1 - driver('Orders placed'))}, in spend by {pct(1 - driver('Net spend'))}, and buying across more products by {pct(1 - driver('Different products bought'))}. The clearest warning sign is time since the last order: a typical step up raises the odds by {pct(driver('Days since last order') - 1)}.</li>
          <li><strong>The model beats common sense.</strong> On customers it never saw, it ranks churners above stayers with an AUC of {m.model.auc} (a simple “no order in {m.rule_days} days” rule scores {m.rule.auc}), and {pct(m.model.top20_churn_rate)} of the customers it ranks riskiest really did churn.</li>
          <li><strong>The money at risk is not where the risk is.</strong> High-risk customers are mostly small, often one-order buyers. {pct(lowBand.revenue_at_risk / churn.revenue_at_risk)} of revenue at risk sits with low-risk customers who spend a lot, which is why the call list is ranked by expected loss (risk × normal spend), not by risk.</li>
          <li><strong>{count(second.customers)} high-risk customers have ordered only once.</strong> This matches the customer journey: the second order is where most customers are lost, so they get a dedicated second-order offer.</li>
          <li><strong>Rescue alone isn’t enough.</strong> Even if the campaigns work as assumed, they keep about {prevented} of {count(churn.expected_churners)} likely churners. Most churn has to be prevented earlier, in the first months of the relationship (see Prevention below).</li>
        </ol>
      </section>

      <section className="card">
        <h2>What drives churn</h2>
        <p className="note">
          How a typical (one standard deviation) increase in each factor changes the odds of churning, holding the others
          equal. Several factors move together (more orders usually means more spend), so read them as a group.
        </p>
        <div className="legend" aria-hidden="true">
          <span><i className="swatch swatch-customers" /> lowers churn risk</span>
          <span><i className="swatch swatch-revenue" /> raises churn risk</span>
        </div>
        <ul className="drivers">
          {m.drivers.map((d) => {
            const effect = Math.log(d.odds_ratio)
            const width = `${(50 * Math.abs(effect)) / maxEffect}%`
            const change = d.odds_ratio < 1 ? `odds −${pct(1 - d.odds_ratio)}` : `odds +${pct(d.odds_ratio - 1)}`
            return (
              <li key={d.feature} className="driver-row">
                <span className="driver-label">{d.feature}</span>
                <span className="driver-track">
                  <span className={`driver-bar ${effect < 0 ? 'lowers' : 'raises'}`}
                    style={effect < 0 ? { right: '50%', width } : { left: '50%', width }} />
                </span>
                <span className="driver-value">{change}</span>
              </li>
            )
          })}
        </ul>
      </section>

      <section className="card">
        <h2>Recovery plan</h2>
        <p className="note">
          Every active customer gets one action, by churn risk, value and order history. Success rates are planning
          assumptions, not measured results: run each campaign against a held-back control group to measure the real
          rate, then update the plan.
        </p>
        <div className="table-scroll table-wide">
          <table>
            <thead>
              <tr>
                <th>Action · who</th><th className="num">Customers</th><th className="num">Avg risk</th>
                <th className="num">Revenue at risk</th><th>What to do</th><th>Channel · when</th>
                <th className="num">Assumed success</th><th className="num">Could save</th>
              </tr>
            </thead>
            <tbody>
              {plan.map((p) => (
                <tr key={p.name}>
                  <td><strong>{p.name}</strong><span className="plan-who">{p.who}</span></td>
                  <td className="num">{count(p.customers)}</td>
                  <td className="num">{p.avg_risk_pct}%</td>
                  <td className="num">{thousands(p.revenue_at_risk)}</td>
                  <td className="action-col">{p.action}</td>
                  <td>{p.channel} · {p.timing}</td>
                  <td className="num">{p.success ? pct(p.success) : '–'}</td>
                  <td className="num">{p.revenue_saved ? thousands(p.revenue_saved) : '–'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card">
        <h2>Call list: start here</h2>
        <p className="note">
          The first 15 of the {churn.call_list_size} customers for account-manager calls ({thousands(call.revenue_at_risk)} at risk
          across all {churn.call_list_size}), biggest expected loss first. Customer IDs are the dataset’s anonymised numbers.
        </p>
        <div className="table-scroll table-wide">
          <table>
            <thead>
              <tr>
                <th className="num">#</th><th>Customer</th><th>Country</th><th className="num">Churn risk</th>
                <th className="num">Days since last order</th><th className="num">Usual gap (days)</th><th className="num">Orders</th>
                <th className="num">Normal 6-month spend</th><th className="num">Revenue at risk</th>
              </tr>
            </thead>
            <tbody>
              {churn.call_list.map((c, i) => (
                <tr key={c.customer_id}>
                  <td className="num">{i + 1}</td><td>{c.customer_id}</td><td>{c.country}</td><td className="num">{c.risk_pct}%</td>
                  <td className="num">{c.days_since_last_order}</td><td className="num">{c.usual_gap_days}</td><td className="num">{c.orders}</td>
                  <td className="num">{pounds(c.normal_6m_spend)}</td><td className="num">{pounds(c.revenue_at_risk)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="two-col">
        <section className="card">
          <h2>Prevention: stop churn before it starts</h2>
          <ul className="plain-list">
            <li><strong>Second-order programme for every new customer.</strong> 27% never place a second order, and those who do take a median 56 days. Follow up every first order within ~6 weeks.</li>
            <li><strong>Reorder reminders at each customer’s usual gap.</strong> Time since the last order is the strongest warning sign; a reminder just before a customer’s normal reorder date catches the drift early.</li>
            <li><strong>Cross-sell to widen the basket.</strong> Customers who buy across more products churn less; recommend related lines with every order.</li>
            <li><strong>Re-score monthly.</strong> Run the model on fresh data each month and act on new names on the call list.</li>
            <li><strong>Fix acquisition too.</strong> The <a href="/customers/retention">retention analysis</a> shows new customer numbers halved in 2011; keeping customers can’t make up for not winning them.</li>
          </ul>
        </section>

        <section className="card">
          <h2>How good is the model?</h2>
          <p className="note">
            Tested on {count(m.test_customers)} customers it never saw during training. AUC measures how well it ranks
            churners above customers who stay (0.5 = coin flip, 1 = perfect).
          </p>
          <table>
            <thead><tr><th>Measure</th><th className="num">Model</th><th className="num">“No order in {m.rule_days} days” rule</th></tr></thead>
            <tbody>
              <tr><td>AUC</td><td className="num"><strong>{m.model.auc}</strong></td><td className="num">{m.rule.auc}</td></tr>
              <tr><td>When it says “will churn”, right</td><td className="num"><strong>{pct(m.model.precision)}</strong></td><td className="num">{pct(m.rule.precision)}</td></tr>
              <tr><td>Share of churners it catches</td><td className="num">{pct(m.model.recall)}</td><td className="num">{pct(m.rule.recall)}</td></tr>
              <tr><td>Churn rate in its riskiest 20%</td><td className="num"><strong>{pct(m.model.top20_churn_rate)}</strong></td><td className="num">{pct(m.rule.top20_churn_rate)}</td></tr>
            </tbody>
          </table>
          <p className="note">
            5-fold cross-validated AUC {m.cv_auc[0]} (range {m.cv_auc[1]}–{m.cv_auc[2]}), so the result is stable. Average predicted
            risk {pct(m.calibration[0])} vs {pct(m.calibration[1])} actual: its probabilities can be read at face value.
            The rule catches slightly more churners only by flagging many more customers who would have stayed.
          </p>
        </section>
      </div>

      <section className="card">
        <h2>Method and limits</h2>
        <ul className="plain-list">
          <li><strong>Features</strong> (all measured before the cut-off, so the model never sees the future): days since last order, days as a customer, orders, orders in the last 90 days, net spend, product range, % returned, average order value, average gap between orders, UK or not.</li>
          <li><strong>Model:</strong> logistic regression on log-scaled, standardised features; chosen because every effect can be read and explained.</li>
          <li><strong>Normal 6-month spend</strong> = net spend over the customer’s whole history, scaled to 6 months (at least half a year of history assumed). Recent spend would undervalue exactly the customers who are drifting away.</li>
          <li><strong>Seasonality:</strong> the model learned from a June–December window and is applied to December–June, the quietest season. Risk may read high for customers who simply pause after Christmas.</li>
          <li><strong>Success rates and savings are assumptions</strong> for planning, and discount costs aren’t subtracted. Test each action against a control group before scaling it.</li>
        </ul>
      </section>

      <footer className="footer">
        <p>
          Data: Online Retail II, UCI Machine Learning Repository. Analysis in Python, pandas and scikit-learn.{' '}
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
