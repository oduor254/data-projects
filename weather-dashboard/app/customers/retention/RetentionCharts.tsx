'use client'

import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

// 2010 is always blue and 2011 always orange, on every chart on the page.
function YearLegend() {
  return (
    <div className="legend" aria-hidden="true">
      <span><i className="swatch swatch-customers" /> 2010</span>
      <span><i className="swatch swatch-revenue" /> 2011</span>
    </div>
  )
}

type MonthRow = { month: string; y2010: number | null; y2011: number | null }

export function NewCustomersChart({ data }: { data: MonthRow[] }) {
  return (
    <>
      <YearLegend />
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} barGap={2}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="month" tickLine={false} />
          <YAxis width={40} tickLine={false} axisLine={false} />
          <Tooltip content={(p) => <YearTooltip {...p} unit=" new customers" />} cursor={{ className: 'recharts-tooltip-cursor' }} />
          <Bar dataKey="y2010" className="seg-customers" maxBarSize={14} radius={[4, 4, 0, 0]} isAnimationActive={false} />
          <Bar dataKey="y2011" className="seg-revenue" maxBarSize={14} radius={[4, 4, 0, 0]} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </>
  )
}

type CurveRow = { month: number; y2010: number | null; y2011: number | null }

export function CurveChart({ data, unit, prefix = '' }: { data: CurveRow[]; unit: string; prefix?: string }) {
  return (
    <>
      <YearLegend />
      <ResponsiveContainer width="100%" height={260}>
        <LineChart data={data} margin={{ top: 8, right: 16, bottom: 16, left: 0 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="month" tickLine={false}
            label={{ value: 'Months after first order', position: 'insideBottom', offset: -10, className: 'axis-label' }} />
          <YAxis width={52} tickLine={false} axisLine={false} unit={unit} tickFormatter={(v: number) => `${prefix}${v.toLocaleString('en-GB')}`} />
          <Tooltip content={(p) => <YearTooltip {...p} prefix={prefix} unit={unit} title={(m: number) => `Month ${m}`} />} />
          <Line dataKey="y2010" className="series-low" stroke="currentColor" strokeWidth={2} isAnimationActive={false}
            dot={{ r: 3, className: 'dot-low' }} activeDot={{ r: 5, className: 'dot-low' }} />
          <Line dataKey="y2011" className="series-high" stroke="currentColor" strokeWidth={2} isAnimationActive={false}
            dot={{ r: 3, className: 'dot-high' }} activeDot={{ r: 5, className: 'dot-high' }} />
        </LineChart>
      </ResponsiveContainer>
    </>
  )
}

/* eslint-disable @typescript-eslint/no-explicit-any -- Recharts passes untyped tooltip props */
function YearTooltip({ active, payload, label, unit = '', prefix = '', title }: any) {
  if (!active || !payload?.length) return null
  const row = payload[0].payload
  const show = (v: number | null) => (v == null ? 'no data yet' : `${prefix}${v.toLocaleString('en-GB')}${unit}`)
  return (
    <div className="tooltip">
      <p className="tooltip-title">{title ? title(label) : label}</p>
      <p>2010: {show(row.y2010)}</p>
      <p>2011: {show(row.y2011)}</p>
    </div>
  )
}
