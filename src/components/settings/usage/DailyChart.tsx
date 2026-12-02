import { useLayoutEffect, useRef, useState } from 'react'
import { daily as orgDaily, num } from '../../../lib/orgUsage'

const HEIGHT = 280
const PAD = { top: 14, right: 18, bottom: 30, left: 46 }

/** Round steps of 1, 2 or 5, up to the first one above the busiest day. */
function ticksFor(max: number) {
  const size = 10 ** Math.floor(Math.log10(Math.max(max, 1) / 4))
  const step = [1, 2, 5, 10].map((n) => n * size).find((n) => n >= max / 4)!
  const ticks = [0]
  while (ticks[ticks.length - 1] < max) ticks.push(ticks[ticks.length - 1] + step)
  return ticks
}

/**
 * A monotone curve: smooth, but it never swings past a real value, so a quiet
 * day cannot appear to fall below zero or rise above what actually happened.
 */
function curve(p: { x: number; y: number }[]) {
  const n = p.length
  const d = p.slice(0, -1).map((a, i) => (p[i + 1].y - a.y) / (p[i + 1].x - a.x))
  const m = p.map((_, i) => {
    if (i === 0) return d[0]
    if (i === n - 1) return d[n - 2]
    return d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i])
  })
  return p.reduce((path, a, i) => {
    if (i === 0) return `M${a.x},${a.y}`
    const prev = p[i - 1]
    const h = (a.x - prev.x) / 3
    return `${path} C${prev.x + h},${prev.y + h * m[i - 1]} ${a.x - h},${a.y - h * m[i]} ${a.x},${a.y}`
  }, '')
}

export function DailyChart({ rows: daily = orgDaily }: { rows?: { date: string; tokens: number }[] }) {
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  const [hover, setHover] = useState<number | null>(null)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    setWidth(el.getBoundingClientRect().width)
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const plotW = Math.max(width - PAD.left - PAD.right, 1)
  const plotH = HEIGHT - PAD.top - PAD.bottom
  const x = (i: number) => PAD.left + (plotW * i) / (daily.length - 1)
  const ticks = ticksFor(Math.max(...daily.map((d) => d.tokens)))
  const y = (v: number) => PAD.top + plotH - (v / ticks[ticks.length - 1]) * plotH
  const points = daily.map((d, i) => ({ x: x(i), y: y(d.tokens) }))
  const peak = daily.reduce((a, b) => (b.tokens > a.tokens ? b : a))
  const step = plotW / (daily.length - 1)

  return (
    <div ref={ref} className="relative w-full" style={{ height: HEIGHT }}>
      {width > 0 && (
        <svg width={width} height={HEIGHT} role="img" aria-label={`Tokens per day, Oct 25 to Oct 31. Busiest day was ${peak.date} at about ${(peak.tokens / 1e6).toFixed(1)} million tokens.`}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} stroke="var(--color-rule)" />
              <text x={PAD.left - 10} y={y(t) + 4} textAnchor="end" fontSize="12" fill="var(--color-grey-500)">
                {t === 0 ? '0' : `${t / 1e6}M`}
              </text>
            </g>
          ))}
          {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={PAD.top + plotH} stroke="var(--color-rule-strong)" />}
          <path d={curve(points)} fill="none" stroke="var(--color-chart-1)" strokeWidth="2" strokeLinecap="round" />
          {daily.map((d, i) => (
            <g key={d.date}>
              <circle cx={x(i)} cy={y(d.tokens)} r={hover === i ? 6 : 4} fill="var(--color-chart-1)" stroke="var(--color-surface)" strokeWidth="2" />
              <text x={x(i)} y={HEIGHT - 8} textAnchor={i === 0 ? 'start' : i === daily.length - 1 ? 'end' : 'middle'} fontSize="12" fill="var(--color-grey-500)">
                {d.date}
              </text>
              <rect
                x={x(i) - step / 2}
                y={0}
                width={step}
                height={HEIGHT}
                fill="transparent"
                tabIndex={0}
                aria-label={`${d.date}: about ${num(d.tokens)} tokens`}
                className="outline-none"
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
              />
            </g>
          ))}
        </svg>
      )}
      {hover !== null && (
        <div
          className="pointer-events-none absolute z-10 rounded-[var(--radius-control)] border border-solid border-rule bg-surface px-[12px] py-[8px] whitespace-nowrap shadow-[var(--shadow-lifted)]"
          style={{
            left: Math.min(Math.max(x(hover) - 70, 0), Math.max(width - 150, 0)),
            top: Math.max(y(daily[hover].tokens) - 70, 0),
          }}
        >
          <p className="text-xs/[var(--leading-snug)] text-grey-500">{daily[hover].date}</p>
          <p className="figures text-sm/[var(--leading-snug)] font-medium text-grey-950">{num(daily[hover].tokens)} tokens</p>
        </div>
      )}
    </div>
  )
}
