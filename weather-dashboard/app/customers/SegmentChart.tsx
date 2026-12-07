'use client'

import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

type Segment = { name: string; customers: number; pct_customers: number; revenue: number; pct_revenue: number }

// Share of customers vs share of revenue per segment: the gap between the two bars is the story.
export default function SegmentChart({ segments }: { segments: Segment[] }) {
  return (
    <>
      <div className="legend" aria-hidden="true">
        <span><i className="swatch swatch-customers" /> % of customers</span>
        <span><i className="swatch swatch-revenue" /> % of revenue</span>
      </div>
      <ResponsiveContainer width="100%" height={segments.length * 52 + 40}>
        <BarChart data={segments} layout="vertical" margin={{ top: 8, right: 48, bottom: 0, left: 8 }} barGap={2}>
          <CartesianGrid horizontal={false} />
          <XAxis type="number" unit="%" tickLine={false} />
          <YAxis type="category" dataKey="name" width={132} tickLine={false} axisLine={false} className="segment-axis" />
          <Tooltip content={SegmentTooltip} cursor={{ className: 'recharts-tooltip-cursor' }} />
          <Bar dataKey="pct_customers" className="seg-customers" maxBarSize={16} radius={[0, 4, 4, 0]} isAnimationActive={false}>
            <LabelList dataKey="pct_customers" position="right" className="bar-label" formatter={(v: unknown) => `${v}%`} />
          </Bar>
          <Bar dataKey="pct_revenue" className="seg-revenue" maxBarSize={16} radius={[0, 4, 4, 0]} isAnimationActive={false}>
            <LabelList dataKey="pct_revenue" position="right" className="bar-label" formatter={(v: unknown) => `${v}%`} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </>
  )
}

/* eslint-disable @typescript-eslint/no-explicit-any -- Recharts passes untyped tooltip props */
function SegmentTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null
  const s = payload[0].payload as Segment
  return (
    <div className="tooltip">
      <p className="tooltip-title">{s.name}</p>
      <p>{s.customers.toLocaleString('en-GB')} customers ({s.pct_customers}%)</p>
      <p>£{Math.round(s.revenue).toLocaleString('en-GB')} revenue ({s.pct_revenue}%)</p>
    </div>
  )
}
