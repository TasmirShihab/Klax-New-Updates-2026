import { useMemo, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { num, pct, tokens, type UsageRow } from '../../../lib/orgUsage'

type SortKey = 'count' | 'input' | 'output' | 'total'

const total = (r: UsageRow) => r.input + r.output

const COLUMNS =
  'grid items-center gap-x-[12px] grid-cols-[minmax(0,1fr)_100px_32px] @md:grid-cols-[minmax(0,1fr)_100px_130px_32px] @2xl:grid-cols-[minmax(0,1fr)_100px_76px_100px_130px_32px] @4xl:grid-cols-[minmax(0,1fr)_64px_104px_84px_112px_190px_32px]'

/** Share is relative to the whole organisation, so the three lists can be compared. */
function ShareBar({ row, whole }: { row: UsageRow; whole: number }) {
  const value = (total(row) / whole) * 100
  return (
    <div className="flex items-center gap-[10px]">
      <div aria-hidden className="h-[6px] min-w-0 flex-1 overflow-hidden rounded-[var(--radius-pill)] bg-grey-100">
        <div className="h-full rounded-[var(--radius-pill)] bg-chart-1" style={{ width: `${Math.max(value, 1)}%` }} />
      </div>
      <span className="figures w-[46px] shrink-0 text-right text-sm text-grey-900">{pct(total(row), whole)}</span>
    </div>
  )
}

/**
 * One table, one job: who or what used the tokens. The numbers people compare
 * are columns; the ones they only sometimes need open under the row.
 */
export function BreakdownTable({ rows, nameLabel, countLabel, unit, whole = tokens.total }: { rows: UsageRow[]; nameLabel: string; countLabel: string; unit: string; whole?: number }) {
  const [sort, setSort] = useState<SortKey>('total')
  const [open, setOpen] = useState<string | null>(null)

  const sorted = useMemo(
    () => [...rows].sort((a, b) => (sort === 'total' ? total(b) - total(a) : b[sort] - a[sort])),
    [rows, sort],
  )

  const head = (key: SortKey, label: string, className = '') => (
    <div role="columnheader" aria-sort={sort === key ? 'descending' : 'none'} className={`text-right ${className}`}>
      <button type="button" onClick={() => setSort(key)} className={`cursor-pointer font-medium whitespace-nowrap hover:text-grey-950 ${sort === key ? 'text-grey-950' : ''}`}>
        {label}
        {sort === key && <span aria-hidden> ↓</span>}
      </button>
    </div>
  )

  return (
    /* Columns answer to the card's width, not the window's: the Settings nav
       takes space on a laptop that it gives back on a tablet. */
    <div role="table" aria-label={`Usage by ${nameLabel.toLowerCase()}`} className="@container w-full">
      <div role="row" className={`${COLUMNS} border-b border-solid border-rule py-[12px] text-xs/[var(--leading-snug)] text-grey-500`}>
        <div role="columnheader" className="font-medium">{nameLabel}</div>
        {head('count', countLabel, 'hidden @4xl:block')}
        {head('input', 'Input', 'hidden @2xl:block')}
        {head('output', 'Output', 'hidden @2xl:block')}
        {head('total', 'Total tokens')}
        <div role="columnheader" className="hidden pl-[8px] font-medium @md:block">Share</div>
        <div role="columnheader"><span className="sr-only">Details</span></div>
      </div>
      {sorted.map((r) => {
        const key = r.id ?? r.name
        const expanded = open === key
        return (
          <div key={key} role="rowgroup" className="border-b border-solid border-rule">
            <div role="row" className={`${COLUMNS} py-[14px] transition-colors hover:bg-grey-50`}>
              <div role="cell" className="min-w-0">
                <span className="block truncate text-sm/[var(--leading-relaxed)] text-grey-950" title={r.name}>{r.name}</span>
                {r.id && <span className="figures block truncate text-xs/[var(--leading-snug)] text-grey-500">{r.id}</span>}
              </div>
              <div role="cell" className="figures hidden text-right text-sm text-grey-600 @4xl:block">{num(r.count)}</div>
              <div role="cell" className="figures hidden text-right text-sm text-grey-600 @2xl:block">{num(r.input)}</div>
              <div role="cell" className="figures hidden text-right text-sm text-grey-600 @2xl:block">{num(r.output)}</div>
              <div role="cell" className="figures text-right text-sm font-medium text-grey-950">{num(total(r))}</div>
              <div role="cell" className="hidden pl-[8px] @md:block"><ShareBar row={r} whole={whole} /></div>
              <div role="cell" className="text-right">
                <button
                  type="button"
                  aria-expanded={expanded}
                  aria-label={`${expanded ? 'Hide' : 'Show'} details for ${key}`}
                  onClick={() => setOpen(expanded ? null : key)}
                  className="inline-flex size-[32px] cursor-pointer items-center justify-center rounded-[var(--radius-pill)] text-grey-500 hover:bg-grey-100 hover:text-grey-950"
                >
                  <ChevronDown size={16} className={`transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`} aria-hidden />
                </button>
              </div>
            </div>
            {expanded && (
              <dl className="grid grid-cols-2 gap-[14px] bg-grey-50 p-[14px] @lg:grid-cols-3 @4xl:grid-cols-6">
                {[
                  [countLabel, num(r.count)],
                  ['Input tokens', num(r.input)],
                  ['Output tokens', num(r.output)],
                  ['Output / input', `${(r.output / r.input).toFixed(3)}×`],
                  [`Avg tokens per ${unit}`, num(Math.round(total(r) / r.count))],
                  ['Share of all tokens', pct(total(r), whole)],
                ].map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-xs/[var(--leading-snug)] text-grey-500">{k}</dt>
                    <dd className="figures text-sm/[var(--leading-relaxed)] font-medium text-grey-950">{v}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        )
      })}
    </div>
  )
}
