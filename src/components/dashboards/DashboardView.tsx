import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import type { Dashboard, Status, Widget } from '../../lib/dashboards'

/**
 * A dashboard, drawn from its widgets: a row of numbers across the top, then
 * cards two to a row where there is room. Tables and the numbers take the full
 * width. Everything is tokens, so a dashboard reads as part of Klax.
 *
 * Type follows the panel, not the window: the title and the big numbers scale
 * with the dashboard's own width (`cqi`), between a token floor and the token
 * they are at full size, so a narrow preview never gets cramped figures.
 */
export function DashboardView({ dashboard, compact = false }: { dashboard: Dashboard; /** Without its title, as in a template's thumbnail. */ compact?: boolean }) {
  /* Cards sit two to a row; one left without a partner takes the whole row, so no row ends in a gap. */
  const half = (w?: Widget) => !!w && w.kind !== 'stats' && w.kind !== 'table'
  let paired = false
  const alone = dashboard.widgets.map((w, i) => {
    if (!half(w)) return (paired = false)
    if (paired) return (paired = false)
    const partner = half(dashboard.widgets[i + 1])
    paired = partner
    return !partner
  })
  return (
    <div className="@container/dash flex flex-col gap-[16px]">
      {!compact && (
        <div className="flex flex-col gap-[4px]">
          <h2 className={`${TITLE} font-medium text-grey-950`}>{dashboard.title}</h2>
          <p className="text-sm/[var(--leading-snug)] text-grey-600">{dashboard.about}</p>
        </div>
      )}
      <div className="grid grid-cols-1 gap-[16px] @2xl/dash:grid-cols-2">
        {dashboard.widgets.map((w, i) => (
          <WidgetCard key={i} widget={w} wide={alone[i]} />
        ))}
      </div>
    </div>
  )
}

/* From the base size up to the token as the dashboard widens. */
const TITLE = 'text-[length:clamp(var(--text-lg),2.6cqi,var(--text-title))]/[var(--leading-snug)]'
/* A number has a card of its own: half the width while the numbers sit two to a row, a quarter once they sit four. */
const STAT = 'text-[length:clamp(var(--text-lg),5.6cqi,var(--text-stat))] @2xl/dash:text-[length:clamp(var(--text-lg),3.4cqi,var(--text-stat))]'
/* A trend's total sits in a card of the full width, or half of it from @2xl. */
const TOTAL = 'text-[length:clamp(var(--text-title),3.4cqi,var(--text-stat))]'

const card = 'flex min-w-0 flex-col gap-[12px] rounded-[var(--radius-field)] border border-solid border-rule bg-surface p-[16px] @2xl/dash:gap-[14px] @4xl/dash:p-[20px]'

function WidgetCard({ widget, wide = false }: { widget: Widget; wide?: boolean }) {
  if (widget.kind === 'stats')
    return (
      <div className="grid grid-cols-2 gap-[12px] @2xl/dash:col-span-2 @2xl/dash:grid-cols-4">
        {widget.items.map((s) => (
          <div key={s.label} className="flex min-w-0 flex-col gap-[4px] rounded-[var(--radius-field)] border border-solid border-rule bg-surface p-[14px] @4xl/dash:gap-[6px] @4xl/dash:p-[16px]">
            <span className="truncate text-xs text-grey-600">{s.label}</span>
            <span className={`figures truncate ${STAT} leading-[var(--leading-tight)] font-medium text-grey-950`}>{s.value}</span>
            {s.note && <span className="truncate text-xs text-grey-500">{s.note}</span>}
          </div>
        ))}
      </div>
    )
  if (widget.kind === 'table')
    return (
      <Card title={widget.title} note={widget.note} wide>
        <div className="-mx-[4px] overflow-x-auto">
          <table className="w-full min-w-[420px] border-collapse text-left text-sm">
            <thead>
              <tr>
                {widget.columns.map((c) => (
                  <th key={c} scope="col" className="border-b border-solid border-rule px-[4px] pb-[8px] text-xs font-normal text-grey-600">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {widget.rows.map((r) => (
                <tr key={r.join()}>
                  {r.map((v, i) => (
                    <td key={i} className={`figures border-b border-solid border-rule px-[4px] py-[10px] ${i === 0 ? 'font-medium text-grey-950' : 'text-grey-800'}`}>
                      {v}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    )
  if (widget.kind === 'bars') {
    const top = Math.max(...widget.items.map((i) => i.value))
    return (
      <Card title={widget.title} note={widget.note} wide={wide}>
        <ul className="flex flex-col gap-[10px]">
          {widget.items.map((b) => (
            <li key={b.label} className="grid grid-cols-[minmax(0,7.5rem)_minmax(0,1fr)_auto] items-center gap-[10px] text-sm">
              <span className="truncate text-grey-800">{b.label}</span>
              <span className="h-[8px] overflow-hidden rounded-[var(--radius-pill)] bg-grey-100">
                <span className="block h-full rounded-[var(--radius-pill)] bg-chart-1 transition-[width] duration-500" style={{ width: `${(b.value / top) * 100}%` }} />
              </span>
              <span className="figures text-right text-grey-950">{b.shown ?? b.value}</span>
            </li>
          ))}
        </ul>
      </Card>
    )
  }
  if (widget.kind === 'trend') return <Trend widget={widget} wide={wide} />
  return (
    <Card title={widget.title} note={widget.note} wide={wide}>
      <ul className="-my-[4px] flex flex-col">
        {widget.items.map((it) => (
          <li key={it.title} className="flex min-w-0 items-center gap-[10px] border-b border-solid border-rule py-[10px] last:border-b-0">
            <StatusDot status={it.status} />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-sm text-grey-950">{it.title}</span>
              <span className="truncate text-xs text-grey-500">{it.meta}</span>
            </span>
            <span className="shrink-0 text-xs text-grey-600">{STATUS_LABEL[it.status]}</span>
          </li>
        ))}
      </ul>
    </Card>
  )
}

const STATUS_LABEL: Record<Status, string> = { waiting: 'Needs you', working: 'Working', done: 'Done', idle: 'Quiet' }
const STATUS_DOT: Record<Status, string> = { waiting: 'bg-caution', working: 'bg-chart-1', done: 'bg-success', idle: 'bg-grey-400' }

function StatusDot({ status }: { status: Status }) {
  return <span aria-hidden className={`size-[8px] shrink-0 rounded-[var(--radius-pill)] ${STATUS_DOT[status]}`} />
}

function Card({ title, note, wide = false, children }: { title: string; note?: string; wide?: boolean; children: ReactNode }) {
  return (
    <section className={`${card} ${wide ? '@2xl/dash:col-span-2' : ''}`}>
      <header className="flex items-baseline justify-between gap-[8px]">
        <h3 className="truncate text-sm font-medium text-grey-950">{title}</h3>
        {note && <span className="shrink-0 text-xs text-grey-500">{note}</span>}
      </header>
      {children}
    </section>
  )
}

/** A line over time, with the area under it washed in the same colour. */
function Trend({ widget, wide }: { widget: Extract<Widget, { kind: 'trend' }>; wide: boolean }) {
  const W = 320
  const H = 96
  const max = Math.max(...widget.points)
  const min = Math.min(...widget.points)
  const xy = widget.points.map((p, i) => [(i / (widget.points.length - 1)) * W, H - 6 - ((p - min) / (max - min || 1)) * (H - 16)] as const)
  const line = xy.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
  return (
    <Card title={widget.title} note={widget.note} wide={wide}>
      {widget.total && <span className={`figures -mt-[6px] ${TOTAL} leading-[var(--leading-tight)] font-medium text-grey-950`}>{widget.total}</span>}
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-[96px] w-full text-chart-1" aria-hidden>
        <polygon points={`0,${H} ${line} ${W},${H}`} className="fill-current opacity-10" />
        <polyline points={line} fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </svg>
      <span className="flex justify-between text-xs text-grey-500">
        <span>{widget.from}</span>
        <span>{widget.to}</span>
      </span>
    </Card>
  )
}

/** A dashboard shrunk to fit its box, as a picture of itself: for template and saved cards. */
export function Thumbnail({ dashboard }: { dashboard: Dashboard }) {
  const box = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0.3)
  const WIDTH = 880
  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const fit = () => setScale(el.clientWidth / WIDTH)
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return (
    <div ref={box} aria-hidden className="pointer-events-none relative aspect-[16/10] w-full overflow-hidden bg-canvas">
      <div className="absolute top-0 left-0 origin-top-left p-[28px]" style={{ width: WIDTH, transform: `scale(${scale})` }}>
        <DashboardView dashboard={dashboard} compact />
      </div>
    </div>
  )
}
