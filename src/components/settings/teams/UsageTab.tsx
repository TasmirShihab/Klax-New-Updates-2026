import { useMemo, useState } from 'react'
import { ChevronRight, Search } from 'lucide-react'
import { Meter } from '../../admin/Meter'
import { PeriodControls } from '../usage/AdminUsage'
import { Avatar } from './Popover'
import { statsOf, type MemberStats, type Tone } from '../../../lib/memberUsage'
import { pct, tokens as orgTokens } from '../../../lib/orgUsage'
import type { MyCredits } from '../../../lib/personalUsage'
import { ME_ID, TEAM_PLANS, initials, num, type Person } from '../../../lib/team'

type Show = 'all' | 'limits' | 'idle'
type SortKey = 'tokens' | 'credits'

const TOP = 10
/** Tokens this week is parked for now: the list ranks by credits alone. */
const SHOW_TOKENS = false

export const TAG_TONE: Record<Tone, string> = {
  alert: 'bg-alert-tint text-alert',
  caution: 'bg-caution-tint text-caution',
  neutral: 'bg-grey-100 text-grey-600',
}

const COLUMNS = `grid grid-cols-[24px_minmax(0,1fr)_16px] items-center gap-x-[12px] @4xl:gap-x-[16px] ${
  SHOW_TOKENS ? '@xl:grid-cols-[24px_minmax(0,1fr)_128px_128px_16px] @4xl:grid-cols-[24px_minmax(0,1fr)_148px_168px_168px_16px]' : '@xl:grid-cols-[24px_minmax(0,1fr)_168px_16px] @4xl:grid-cols-[24px_minmax(0,1fr)_168px_220px_16px]'
}`

function MonthCell({ p, s }: { p: Person; s: MemberStats }) {
  const plan = p.plan ? TEAM_PLANS[p.plan] : null
  if (!plan) return <span className="text-sm text-grey-500">{p.creditsUsed ? `${num(p.creditsUsed)} shared` : 'No plan'}</span>
  const share = s.credits.month / plan.monthlyCredits
  return (
    <div className="flex min-w-0 flex-col gap-[5px]">
      <span className="figures text-sm/[var(--leading-snug)] text-grey-900">
        {num(s.credits.month)} <span className="text-xs text-grey-500">of {num(plan.monthlyCredits)}</span>
      </span>
      <Meter value={s.credits.month} max={plan.monthlyCredits} state={share >= 1 ? 'limit' : share >= 0.8 ? 'near' : 'ok'} label={`${p.name}: ${s.credits.month} of ${plan.monthlyCredits} credits used this month`} />
    </div>
  )
}

function TokensCell({ s }: { s: MemberStats }) {
  if (!s.tokens) return <span className="text-sm text-grey-500">No use</span>
  return (
    <div className="flex min-w-0 flex-col gap-[1px]">
      <span className="figures truncate text-sm/[var(--leading-snug)] font-medium text-grey-950">{num(s.tokens)}</span>
      <span className="figures text-xs/[var(--leading-snug)] text-grey-500">{pct(s.tokens, orgTokens.total)} of all</span>
    </div>
  )
}

/**
 * Teams · Usage. Who uses the most, highest first: the top ten to start, everyone
 * one click away, and anyone by search. A row opens that person's usage, next to
 * the plan and credit access it might change. Tags only appear when there's a decision.
 */
export function UsageTab({ people, mine, onOpen }: { people: Person[]; mine: MyCredits; onOpen: (id: string, list: string[]) => void }) {
  const [query, setQuery] = useState('')
  const [show, setShow] = useState<Show>('all')
  const [sort, setSort] = useState<SortKey>(SHOW_TOKENS ? 'tokens' : 'credits')
  const [everyone, setEveryone] = useState(false)

  const ranked = useMemo(() => {
    const list = people.map((p) => ({ p, s: statsOf(p, mine) }))
    return list.sort((a, b) => (sort === 'tokens' ? b.s.tokens - a.s.tokens : b.s.credits.month - a.s.credits.month) || a.p.name.localeCompare(b.p.name)).map((row, i) => ({ ...row, rank: i + 1 }))
  }, [people, mine, sort])

  const atLimit = (s: MemberStats) => s.signal?.tone === 'alert' || s.signal?.tone === 'caution'
  const q = query.trim().toLowerCase()
  const matching = ranked
    .filter(({ s }) => show === 'all' || (show === 'limits' ? atLimit(s) : s.tokens === 0))
    .filter(({ p }) => !q || p.name.toLowerCase().includes(q) || p.email.toLowerCase().includes(q))
  const capped = !everyone && !q && show === 'all' && matching.length > TOP
  const rows = capped ? matching.slice(0, TOP) : matching
  const list = rows.map(({ p }) => p.id)

  const pills: [Show, string, number][] = [
    ['all', 'All', ranked.length],
    ['limits', 'At or near a limit', ranked.filter(({ s }) => atLimit(s)).length],
    ['idle', 'Not using', ranked.filter(({ s }) => s.tokens === 0).length],
  ]
  const by = sort === 'tokens' ? 'tokens' : 'credits'
  const heading = show === 'limits' ? 'At or near a limit' : show === 'idle' ? 'No use this week' : capped ? `Top ${TOP} by ${by}` : `Everyone by ${by}`

  const head = (key: SortKey, label: string) => (
    <div role="columnheader" aria-sort={sort === key ? 'descending' : 'none'}>
      <button type="button" onClick={() => setSort(key)} className={`cursor-pointer text-sm font-medium whitespace-nowrap hover:text-grey-950 ${sort === key ? 'text-grey-950' : 'text-grey-600'}`}>
        {label}
        {sort === key && <span aria-hidden> ↓</span>}
      </button>
    </div>
  )

  return (
    <div className="flex flex-col gap-[16px]">
      <div className="flex flex-wrap items-center gap-[10px]">
        <label className="flex h-[40px] w-full items-center gap-[10px] rounded-[var(--radius-control)] border border-solid border-rule bg-surface px-[12px] text-grey-500 focus-within:border-grey-400 md:max-w-[320px]">
          <Search size={16} className="shrink-0" aria-hidden />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find anyone by name or email" aria-label="Find anyone by name or email" className="w-full min-w-0 bg-transparent text-sm text-grey-900 outline-none placeholder:text-grey-500" />
        </label>
        <div role="radiogroup" aria-label="Show" className="flex flex-wrap gap-[8px] md:ml-auto">
          {pills.map(([id, label, count]) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={show === id}
              onClick={() => setShow(id)}
              className={`flex h-[40px] cursor-pointer items-center gap-[8px] rounded-[var(--radius-control)] border border-solid px-[14px] text-sm font-medium ${
                show === id ? 'border-grey-900 bg-grey-900 text-white' : 'border-rule bg-surface text-grey-900 hover:bg-grey-50'
              }`}
            >
              {label} <span className={`figures text-xs ${show === id ? 'text-grey-200' : 'text-grey-500'}`}>{count}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-[12px] pt-[8px]">
        <h2 className="text-base/[var(--leading-snug)] font-medium text-grey-950">{heading}</h2>
        <PeriodControls />
      </div>

      <div role="table" aria-label="Usage by person" className="@container rounded-[var(--radius-card)] border border-solid border-rule bg-surface">
        <div role="row" className={`${COLUMNS} hidden rounded-t-[var(--radius-card)] border-b border-solid border-rule bg-grey-50 px-[16px] py-[12px] @xl:grid`}>
          <span role="columnheader" className="text-sm font-medium text-grey-600">#</span>
          <span role="columnheader" className="text-sm font-medium text-grey-600">Person</span>
          <span role="columnheader" className="hidden text-sm font-medium text-grey-600 @4xl:block">Plan</span>
          {head('credits', 'Credits this month')}
          {SHOW_TOKENS && head('tokens', 'Tokens this week')}
          <span role="columnheader"><span className="sr-only">Open</span></span>
        </div>

        {rows.map(({ p, s, rank }) => (
          <div
            key={p.id}
            role="row"
            onClick={() => onOpen(p.id, list)}
            className={`${COLUMNS} cursor-pointer gap-y-[10px] border-b border-solid border-rule px-[16px] py-[14px] last:rounded-b-[var(--radius-card)] last:border-b-0 hover:bg-grey-50`}
          >
            <span role="cell" className="figures text-sm text-grey-500">{rank}</span>
            <div role="cell" className="flex min-w-0 items-center gap-[12px]">
              <span className="contents @xl:hidden @4xl:contents">
                <Avatar name={initials(p.name)} />
              </span>
              <div className="flex min-w-0 flex-col">
                <span className="flex min-w-0 flex-wrap items-center gap-x-[8px]">
                  <button type="button" aria-label={`View usage for ${p.name}`} className="min-w-0 cursor-pointer truncate text-left text-sm/[var(--leading-relaxed)] font-medium text-grey-950">
                    {p.name}{p.id === ME_ID && <span className="font-normal text-grey-500"> (you)</span>}
                  </button>
                  {s.signal && <span className={`my-[1px] rounded-[var(--radius-pill)] px-[8px] text-xs/[20px] font-medium whitespace-nowrap ${TAG_TONE[s.signal.tone]}`}>{s.signal.tag}</span>}
                </span>
                <span className="truncate text-xs/[var(--leading-snug)] text-grey-500 @4xl:hidden">{p.plan ? TEAM_PLANS[p.plan].name : 'No plan'}</span>
                <span title={p.email} className="hidden truncate text-xs/[var(--leading-snug)] text-grey-500 @4xl:block">{p.email}</span>
              </div>
            </div>
            <span role="cell" className="hidden truncate text-sm text-grey-800 @4xl:block">{p.plan ? TEAM_PLANS[p.plan].name : '–'}</span>
            <div className="order-last col-span-full grid grid-cols-2 gap-[16px] pl-[36px] @xl:contents">
              <div role="cell" className="min-w-0"><MonthCell p={p} s={s} /></div>
              {SHOW_TOKENS && <div role="cell" className="min-w-0"><TokensCell s={s} /></div>}
            </div>
            <span role="cell" className="flex justify-end text-grey-400"><ChevronRight size={16} aria-hidden /></span>
          </div>
        ))}

        {rows.length === 0 && <p className="px-[16px] py-[48px] text-center text-sm text-grey-600">{q ? 'No one matches that search.' : 'No one here right now.'}</p>}
      </div>

      {!q && show === 'all' && ranked.length > TOP && (
        <div className="flex flex-wrap items-center justify-between gap-[12px]">
          <span className="figures text-sm text-grey-600">Showing {rows.length} of {ranked.length} people</span>
          <button type="button" onClick={() => setEveryone(!everyone)} className="flex h-[40px] shrink-0 cursor-pointer items-center rounded-[var(--radius-control)] border border-solid border-rule bg-surface px-[14px] text-sm font-medium text-grey-900 hover:bg-grey-50">
            {everyone ? `Show top ${TOP}` : `Show all ${ranked.length} people`}
          </button>
        </div>
      )}
    </div>
  )
}
