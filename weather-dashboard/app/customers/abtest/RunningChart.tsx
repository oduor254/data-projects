'use client'

import { Area, CartesianGrid, ComposedChart, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

type Day = { day: string; diff_pp: number; low_pp: number; high_pp: number; p: number }

const short = (iso: string) => new Date(`${iso}T00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
const signed = (v: number) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(2)}`

// The estimate of (new − old) as users accumulate: the band is the 95% range, the line the best guess.
export default function RunningChart({ data }: { data: Day[] }) {
  const rows = data.map((d) => ({ ...d, range: [d.low_pp, d.high_pp] }))
  return (
    <ResponsiveContainer width="100%" height={260}>
      <ComposedChart data={rows} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="day" tickLine={false} tickFormatter={short} minTickGap={24} />
        <YAxis width={40} tickLine={false} axisLine={false} domain={[-1.2, 1.2]} ticks={[-1, -0.5, 0, 0.5, 1]}
          tickFormatter={(v: number) => (v ? `${v > 0 ? '+' : '−'}${Math.abs(v)}` : '0')} />
        <ReferenceLine y={0} className="zero-line" />
        <Area dataKey="range" className="ci-band" stroke="none" isAnimationActive={false} activeDot={false} />
        <Line dataKey="diff_pp" className="series-low" stroke="currentColor" strokeWidth={2} dot={false}
          activeDot={{ r: 5, className: 'dot-low' }} isAnimationActive={false} />
        <Tooltip content={<DayTooltip />} cursor={{ className: 'recharts-tooltip-cursor' }} />
      </ComposedChart>
    </ResponsiveContainer>
  )
}

/* eslint-disable @typescript-eslint/no-explicit-any -- Recharts passes untyped tooltip props */
function DayTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null
  const d: Day = payload[0].payload
  return (
    <div className="tooltip">
      <p className="tooltip-title">Up to {short(d.day)}</p>
      <p>New − old: {signed(d.diff_pp)} pp</p>
      <p>95% range: {signed(d.low_pp)} to {signed(d.high_pp)} pp</p>
      <p>p-value: {d.p.toFixed(2)}</p>
    </div>
  )
}
