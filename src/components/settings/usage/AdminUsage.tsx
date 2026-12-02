import { useState, type ComponentProps, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight, Download, Info } from 'lucide-react'
import { DailyChart } from './DailyChart'
import { BreakdownTable } from './BreakdownTable'
import { WorkspaceSwitcher } from '../scope'
import { CreditOverview } from './CreditOverview'
import { usageRows, type MemberUsage } from '../../../lib/memberUsage'
import type { UsageData } from '../../../lib/personalUsage'
import type { Person } from '../../../lib/team'
import { num, orgUsageData as org, pct, period } from '../../../lib/orgUsage'

export function Card({ title, sub, right, children }: { title: string; sub?: string; right?: ReactNode; children: ReactNode }) {
  return (
    <section className="flex min-w-0 flex-col gap-[20px] rounded-[var(--radius-card)] border border-solid border-rule bg-surface p-[16px] md:p-[24px]">
      <header className="flex flex-wrap items-start justify-between gap-[12px]">
        <div className="flex min-w-0 flex-col gap-[2px]">
          <h2 className="text-[length:var(--text-lg)]/[var(--leading-snug)] font-medium text-grey-950">{title}</h2>
          {sub && <p className="text-sm/[var(--leading-snug)] text-grey-500">{sub}</p>}
        </div>
        {right}
      </header>
      {children}
    </section>
  )
}

export function TokenUsage({ data }: { data: UsageData }) {
  const { tokens, turns } = data
  const rows = [
    { label: 'Input', hint: 'New text sent to the AI', value: tokens.input, fill: 'bg-chart-1' },
    { label: 'Cached input', hint: 'Earlier context reused, instead of sent again', value: tokens.cached, fill: 'bg-chart-2' },
    { label: 'Cache write', hint: 'Context saved for reuse', value: tokens.cacheWrite, fill: 'bg-chart-3' },
    { label: 'Output', hint: 'What the AI wrote back', value: tokens.output, fill: 'bg-chart-4' },
  ]
  return (
    <Card title="Token usage" sub={period}>
      <div className="flex items-baseline justify-between gap-[16px] border-b border-solid border-rule pb-[16px]">
        <span className="text-sm text-grey-600">Total tokens</span>
        <span className="figures text-[length:var(--text-stat)]/[var(--leading-tight)] font-medium text-grey-950">{num(tokens.total)}</span>
      </div>
      <ul className="flex flex-col gap-[18px]">
        {rows.map((r) => (
          <li key={r.label} className="flex flex-col gap-[6px]">
            <div className="flex flex-wrap items-baseline justify-between gap-x-[16px]">
              <span className="text-sm/[var(--leading-relaxed)] font-medium text-grey-950">{r.label}</span>
              <span className="figures text-sm text-grey-900">
                {num(r.value)} <span className="text-grey-500">({pct(r.value, tokens.total)})</span>
              </span>
            </div>
            <div role="meter" aria-label={`${r.label} share of total tokens`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((r.value / tokens.total) * 100)} className="h-[8px] overflow-hidden rounded-[var(--radius-pill)] bg-grey-100">
              <div className={`h-full rounded-[var(--radius-pill)] ${r.fill}`} style={{ width: `${Math.max((r.value / tokens.total) * 100, 1)}%` }} />
            </div>
            <p className="text-xs/[var(--leading-snug)] text-grey-500">
              {r.hint} · {num(Math.round(r.value / turns))} avg per request
            </p>
          </li>
        ))}
      </ul>
      <p className="border-t border-solid border-rule pt-[14px] text-xs/[var(--leading-snug)] text-grey-500">
        Image input {tokens.imageInput} · Image output {tokens.imageOutput}
      </p>
    </Card>
  )
}

export function Activity({ data }: { data: MemberUsage }) {
  const { tokens, turns, activeDays, modelCalls } = data
  const rows = [
    ['Turns', num(turns), 'Messages sent to Buddy and agents'],
    ['Active days', `${activeDays} of 7`, 'Days with at least one turn'],
    ['Model calls', num(modelCalls), 'One turn can make several calls'],
    ['Tokens per turn', num(Math.round(tokens.total / turns)), 'Average across the week'],
    ['All input vs output', `${pct(tokens.allInput, tokens.total)} / ${pct(tokens.output, tokens.total)}`, `${num(tokens.allInput)} vs ${num(tokens.output)} · ratio ${(tokens.output / tokens.allInput).toFixed(3)}×`],
  ]
  return (
    <Card title="Activity" sub={period}>
      <dl className="flex flex-col">
        {rows.map(([k, v, hint]) => (
          <div key={k} className="flex items-start justify-between gap-[16px] border-b border-solid border-rule py-[13px] first:pt-0 last:border-b-0 last:pb-0">
            <dt className="flex flex-col">
              <span className="text-sm/[var(--leading-relaxed)] text-grey-900">{k}</span>
              <span className="text-xs/[var(--leading-snug)] text-grey-500">{hint}</span>
            </dt>
            <dd className="figures text-sm/[var(--leading-relaxed)] font-medium whitespace-nowrap text-grey-950">{v}</dd>
          </div>
        ))}
      </dl>
    </Card>
  )
}

/** Plain ranked bars: nine slices of a donut cannot be compared; nine bars can. */
export function RankedBars({ rows, whole, unit }: { rows: { name: string; value: number }[]; whole: number; unit?: string }) {
  const top = Math.max(...rows.map((r) => r.value))
  return (
    <ul className="flex flex-col gap-[12px]">
      {rows.map((r) => (
        <li key={r.name} className="flex flex-col gap-[5px]">
          <div className="flex flex-wrap items-baseline justify-between gap-x-[12px] text-sm/[var(--leading-snug)]">
            <span className="text-grey-900">{r.name}</span>
            <span className="figures text-grey-900">
              {num(r.value)}{unit ? ` ${unit}` : ''} <span className="text-grey-500">· {pct(r.value, whole)}</span>
            </span>
          </div>
          <div aria-hidden className="h-[6px] overflow-hidden rounded-[var(--radius-pill)] bg-grey-100">
            <div className="h-full rounded-[var(--radius-pill)] bg-grey-900" style={{ width: `${Math.max((r.value / top) * 100, 1)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  )
}

type Tab = 'models' | 'agents' | 'people'

const TABS: { id: Tab; label: string }[] = [
  { id: 'people', label: 'People' },
  { id: 'models', label: 'Models' },
  { id: 'agents', label: 'Agents' },
]

type View = 'personal' | 'org'

const VIEWS: { id: View; label: string }[] = [
  { id: 'personal', label: 'Personal' },
  { id: 'org', label: 'Organization' },
]

export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { id: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="tablist" aria-label={label} className="flex w-fit gap-[4px] rounded-[var(--radius-pill)] border border-solid border-rule bg-surface p-[4px]">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="tab"
          aria-selected={value === o.id}
          onClick={() => onChange(o.id)}
          className={`h-[32px] cursor-pointer rounded-[var(--radius-pill)] px-[16px] text-sm font-medium transition-colors ${
            value === o.id ? 'bg-grey-900 text-white' : 'text-grey-600 hover:text-grey-950'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

/**
 * Admin · Usage. The whole organisation's AI use, answering four questions in
 * order: how much, when, who or what used it, and on what. Every number from
 * the previous page is here; what changed is the order and the charts.
 */
export function AdminUsage({
  people,
  credits,
  personal,
  onOpenTeamsUsage,
}: {
  people: Person[]
  credits: Omit<ComponentProps<typeof CreditOverview>, 'people'>
  /** The admin's own usage, exactly as any member sees theirs. */
  personal: ReactNode
  onOpenTeamsUsage: () => void
}) {
  const [tab, setTab] = useState<Tab>('people')
  const [view, setView] = useState<View>('org')

  return (
    <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-[24px] px-[16px] pt-[32px] pb-[64px] md:px-[40px]">
      <header className="flex flex-wrap items-start justify-between gap-[16px]">
        <div className="flex min-w-0 flex-1 basis-[280px] flex-col gap-[4px]">
          <div className="flex items-center gap-[12px]">
            <h1 className="text-[length:var(--text-title)]/[var(--leading-snug)] font-medium text-grey-950">Usage</h1>
            <span className="rounded-[var(--radius-pill)] border border-solid border-rule px-[10px] py-[2px] text-xs font-medium text-grey-600">Beta</span>
          </div>
          <p className="text-sm/[var(--leading-snug)] text-grey-500">
            {view === 'org' ? 'How your organization uses AI. Visible only to admins.' : "Your plan, your credits and how you've used them."}
          </p>
        </div>
        <WorkspaceSwitcher />
      </header>

      <div className="flex flex-wrap items-center justify-between gap-[12px]">
        <Segmented label="Whose usage" value={view} onChange={setView} options={VIEWS} />
        <PeriodControls />
      </div>

      {view === 'personal' ? (
        personal
      ) : (
        <>
          <CreditOverview people={people} {...credits} />

          <p className="flex items-start gap-[10px] rounded-[var(--radius-card)] border border-solid border-rule bg-surface px-[16px] py-[12px] text-sm/[var(--leading-snug)] text-grey-600">
            <Info size={16} strokeWidth={1.8} className="mt-[1px] shrink-0" aria-hidden />
            Usage is unlimited for this organization. Usage enforcement is switched off, so no limits apply.
          </p>

          <div className="grid gap-[16px] xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <TokenUsage data={org} />
            <Activity data={org} />
          </div>

          <Card title="Daily activity" sub="Tokens used each day">
            <DailyChart />
          </Card>

          <Card title="Who and what used the tokens" sub="Highest use first. Open a row for more detail." right={<Segmented label="Breakdown" value={tab} onChange={setTab} options={TABS} />}>
            {tab === 'models' && <BreakdownTable rows={org.models} nameLabel="Model" countLabel="Calls" unit="call" />}
            {tab === 'agents' && <BreakdownTable rows={org.agents} nameLabel="Agent" countLabel="Turns" unit="turn" />}
            {tab === 'people' && (
              <>
                <BreakdownTable rows={usageRows(people)} nameLabel="Person" countLabel="Turns" unit="turn" />
                <button type="button" onClick={onOpenTeamsUsage} className="w-fit cursor-pointer text-sm font-medium text-grey-900 underline underline-offset-2 hover:text-grey-950">
                  See each person's limits and act on them in Teams
                </button>
              </>
            )}
          </Card>

          <div className="grid gap-[16px] lg:grid-cols-2">
            <Card title="By operation" sub="What the tokens were spent on">
              <RankedBars rows={org.operations} whole={org.tokens.total} />
            </Card>
            <Card title="By provider" sub="Share of model calls">
              <RankedBars rows={org.providers} whole={org.modelCalls} unit="calls" />
            </Card>
          </div>

          <p className="text-xs/[var(--leading-snug)] text-grey-500">
            Turns and model calls are counted independently. Unknown means the model or provider was not recorded.
          </p>
        </>
      )}
    </div>
  )
}

/** The week being shown, and exporting it. */
export function PeriodControls() {
  return (
    <div className="flex items-center gap-[12px]">
      <div className="flex h-[40px] items-center rounded-[var(--radius-control)] border border-solid border-rule bg-surface">
        <button type="button" aria-label="Previous week" className="flex size-[38px] cursor-pointer items-center justify-center text-grey-600 hover:text-grey-950">
          <ChevronLeft size={16} aria-hidden />
        </button>
        <span className="figures px-[4px] text-sm/[var(--leading-snug)] font-medium whitespace-nowrap text-grey-900">{period}</span>
        <button type="button" aria-label="Next week" disabled className="flex size-[38px] cursor-not-allowed items-center justify-center text-grey-200">
          <ChevronRight size={16} aria-hidden />
        </button>
      </div>
      <button type="button" aria-label="Export usage as CSV" title="Export usage as CSV" className="flex size-[40px] cursor-pointer items-center justify-center rounded-[var(--radius-control)] border border-solid border-rule bg-surface text-grey-600 hover:bg-grey-50 hover:text-grey-950">
        <Download size={18} strokeWidth={1.6} aria-hidden />
      </button>
    </div>
  )
}
