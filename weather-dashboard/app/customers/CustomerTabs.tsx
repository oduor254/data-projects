import Link from 'next/link'

// The customer analytics section: one tab per analysis.
const TABS = [
  { href: '/customers', label: 'Segmentation (RFM)' },
  { href: '/customers/retention', label: 'Retention (cohorts)' },
  { href: '/customers/churn', label: 'Churn (prediction)' },
  { href: '/customers/abtest', label: 'A/B test' },
]

export default function CustomerTabs({ active }: { active: string }) {
  return (
    <nav className="tabs" aria-label="Customer analytics">
      {TABS.map((t) => (
        <Link key={t.href} href={t.href} className="tab" aria-current={t.href === active ? 'page' : undefined}>
          {t.label}
        </Link>
      ))}
    </nav>
  )
}
