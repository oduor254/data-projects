import Link from 'next/link'

const REPO_URL = 'https://github.com/oduor254/data-projects'

// One card per project. Add a new project here and give it its own folder under app/.
const PROJECTS = [
  {
    href: '/etl', icon: '🐍', title: 'Weather ETL Pipeline', skill: 'Python · ETL',
    text: 'Pulls daily weather for 14 cities from the Open-Meteo API, cleans it, and loads it into Postgres every morning. Safe to re-run: it never duplicates rows.',
    code: `${REPO_URL}/tree/main/weather-etl`,
  },
  {
    href: '/sql', icon: '🗃️', title: 'SQL Weather Analysis', skill: 'SQL',
    text: 'Six questions about Nairobi and Mombasa answered in PostgreSQL, from aggregates to window functions and a gaps-and-islands problem. Each query runs live on this site.',
    code: `${REPO_URL}/tree/main/sql-weather-analysis`,
  },
  {
    href: '/weather', icon: '🌦️', title: 'World Weather Dashboard', skill: 'Full-stack · Data viz',
    text: 'Live conditions, what to wear, and a year of history for 14 cities. Next.js API on top of the pipeline’s database, with charts, trendlines and five themes.',
    code: `${REPO_URL}/tree/main/weather-dashboard`,
  },
  {
    href: '/customers', icon: '🧑‍🤝‍🧑', title: 'Customer Analytics: Segments, Retention, Churn, A/B Test', skill: 'Python · pandas · SQL · scikit-learn · SciPy',
    text: 'RFM segmentation of 5,800+ real customers of a UK online retailer (14% bring in 52% of revenue), a SQL cohort analysis (new customers fell 54% while retention held), a churn model with a recovery plan, and a 290,000-user A/B test.',
    code: `${REPO_URL}/tree/main/customer-segmentation`,
  },
]

export default function Home() {
  return (
    <main className="page">
      <header className="header">
        <div>
          <h1>Data Projects</h1>
          <p className="subtitle">
            One small project for each core data analytics skill, all on real data. The weather projects connect:
            the pipeline collects the data, SQL analyses it, and the dashboard puts it online. The customer project
            applies the same skills to a business question.
          </p>
        </div>
      </header>

      <div className="project-grid">
        {PROJECTS.map((p) => (
          <article key={p.href} className="card project-card">
            <p className="project-skill">{p.skill}</p>
            <h2><span aria-hidden="true">{p.icon}</span> {p.title}</h2>
            <p>{p.text}</p>
            <p className="project-links">
              <Link href={p.href} className="button-link">Open project</Link>
              <a href={p.code}>Code on GitHub</a>
            </p>
          </article>
        ))}
      </div>

      <footer className="footer">
        <p>
          Data: <a href="https://open-meteo.com/">Open-Meteo</a> and <a href="https://archive.ics.uci.edu/dataset/502/online+retail+ii">Online Retail II</a> (UCI). Stack: Python, PostgreSQL (Neon), Next.js on Vercel.{' '}
          <a href={REPO_URL}>All source code on GitHub</a>
        </p>
      </footer>
    </main>
  )
}
