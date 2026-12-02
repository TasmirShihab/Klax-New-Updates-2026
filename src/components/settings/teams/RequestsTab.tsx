import { useState } from 'react'
import { ArrowRight, Check, Search } from 'lucide-react'
import { Switch } from '../account/parts'
import { Avatar } from './Popover'
import { PlanPicker } from './PlanPicker'
import { TEAM_PLANS, initials, type Person, type PlanId, type UpdateRequest } from '../../../lib/team'

type Show = 'all' | 'upgrade' | 'credits'

const base = 'flex h-[40px] min-w-0 flex-1 cursor-pointer items-center justify-center gap-[6px] rounded-[var(--radius-pill)] px-[16px] text-sm font-medium whitespace-nowrap @5xl:w-[128px] @5xl:flex-none'
const primary = `${base} bg-grey-950 text-white hover:bg-grey-800`
const secondary = `${base} border border-solid border-grey-200 bg-surface text-grey-950 hover:bg-grey-50`

/**
 * Teams · Requests. Who asked, what they need, and three simple answers: switch on
 * credit access, upgrade their plan, or decline.
 */
export function RequestsTab({
  requests,
  people,
  free,
  onUpgrade,
  onAccess,
  onDecline,
  onViewUsage,
}: {
  requests: UpdateRequest[]
  people: Person[]
  free: Record<PlanId, number>
  onUpgrade: (r: UpdateRequest, plan: PlanId) => void
  onAccess: (r: UpdateRequest, on: boolean) => void
  onDecline: (r: UpdateRequest) => void
  onViewUsage: (r: UpdateRequest) => void
}) {
  const [query, setQuery] = useState('')
  const [show, setShow] = useState<Show>('all')

  const who = (r: UpdateRequest) => people.find((p) => p.id === r.personId)!
  const open = requests.filter((r) => r.status === 'open')
  const handled = requests.filter((r) => r.status === 'handled')
  const q = query.trim().toLowerCase()
  const rows = open
    .filter((r) => show === 'all' || r.kind === show)
    .filter((r) => !q || who(r).name.toLowerCase().includes(q) || who(r).email.toLowerCase().includes(q))

  const grid = 'grid grid-cols-1 gap-[16px] @5xl:grid-cols-[220px_minmax(0,1fr)_auto] @5xl:items-center @5xl:gap-[24px]'
  const pills: [Show, string, number][] = [
    ['all', 'All', open.length],
    ['upgrade', 'Plan upgrades', open.filter((r) => r.kind === 'upgrade').length],
    ['credits', 'Credits', open.filter((r) => r.kind === 'credits').length],
  ]
  const askedFor = (r: UpdateRequest, p: Person) => (r.kind === 'upgrade' && r.target ? `${p.plan ? TEAM_PLANS[p.plan].name : 'No plan'} to ${TEAM_PLANS[r.target].name}` : p.creditAccess ? 'More shared credits' : 'Access to shared credits')

  return (
    <div className="flex flex-col gap-[32px]">
      <div className="flex flex-wrap items-center gap-[10px]">
        <label className="flex h-[40px] w-full items-center gap-[10px] rounded-[var(--radius-control)] border border-solid border-rule bg-surface px-[12px] text-grey-500 focus-within:border-grey-400 md:max-w-[320px]">
          <Search size={16} className="shrink-0" aria-hidden />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name or email" aria-label="Search requests by name or email" className="w-full min-w-0 bg-transparent text-sm text-grey-900 outline-none placeholder:text-grey-500" />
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

      <section aria-label="Waiting for an answer" className="@container flex flex-col gap-[12px]">
        <ul className="rounded-[var(--radius-card)] border border-solid border-rule bg-surface">
          {rows.map((r) => {
            const p = who(r)
            const upgrade = r.kind === 'upgrade' && !!r.target
            return (
              <li key={r.id} className={`${grid} border-b border-solid border-rule p-[20px] last:rounded-b-[var(--radius-card)] last:border-b-0`}>
                <div className="flex min-w-0 items-center gap-[12px]">
                  <Avatar name={initials(p.name)} />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-sm/[var(--leading-relaxed)] font-medium text-grey-950">{p.name}</span>
                    <span title={p.email} className="truncate text-xs/[var(--leading-snug)] text-grey-500">{p.email}</span>
                  </div>
                </div>

                <div className="flex min-w-0 flex-col gap-[4px]">
                  {upgrade && r.target ? (
                    <p aria-label={askedFor(r, p)} className="flex flex-wrap items-center gap-[6px] text-sm/[var(--leading-relaxed)] font-medium text-grey-950">
                      {p.plan ? TEAM_PLANS[p.plan].name : 'No plan'}
                      <ArrowRight size={14} className="text-grey-500" aria-hidden />
                      {TEAM_PLANS[r.target].name}
                    </p>
                  ) : (
                    <p className="text-sm/[var(--leading-relaxed)] font-medium text-grey-950">{askedFor(r, p)}</p>
                  )}
                  <p className="figures text-xs/[var(--leading-snug)] text-grey-500">{r.reason} · {r.when} · <button type="button" aria-label={`View usage for ${p.name}`} onClick={() => onViewUsage(r)} className="cursor-pointer font-medium text-grey-900 underline underline-offset-2 hover:text-grey-950">View usage</button></p>
                  {r.note && <p className="text-sm/[var(--leading-snug)] text-grey-800">“{r.note}”</p>}
                </div>

                <div className="flex min-w-0 flex-col gap-[12px] @5xl:flex-row @5xl:items-center @5xl:gap-[16px]">
                  <div className="flex items-center justify-between gap-[10px] @5xl:justify-start">
                    <span className="text-sm whitespace-nowrap text-grey-800">Credit access</span>
                    <Switch on={p.creditAccess} label={`Credit access for ${p.name}`} onChange={() => onAccess(r, !p.creditAccess)} />
                  </div>
                  <div className="flex items-center gap-[8px]">
                    <button type="button" aria-label={`Decline request from ${p.name}`} onClick={() => onDecline(r)} className={secondary}>
                      Decline
                    </button>
                    {upgrade && r.target ? (
                      <button type="button" aria-label={`Upgrade ${p.name}`} onClick={() => onUpgrade(r, r.target!)} className={primary}>
                        Upgrade
                      </button>
                    ) : (
                      <PlanPicker
                        value={p.plan}
                        free={free}
                        label={`Upgrade ${p.name}`}
                        onPick={(plan) => plan && onUpgrade(r, plan)}
                        hideRemove
                        align="right"
                        className="min-w-0 flex-1 @5xl:w-[128px] @5xl:flex-none"
                        renderTrigger={({ open: on, toggle }) => (
                          <button type="button" aria-label={`Upgrade ${p.name}`} aria-expanded={on} onClick={toggle} className={`${primary} w-full`}>
                            Upgrade
                          </button>
                        )}
                      />
                    )}
                  </div>
                </div>
              </li>
            )
          })}
          {rows.length === 0 && (
            <li className="px-[20px] py-[48px] text-center text-sm text-grey-600">{open.length ? 'No request matches that search.' : 'No requests waiting. New ones will show up here.'}</li>
          )}
        </ul>
      </section>

      {handled.length > 0 && (
        <section aria-labelledby="handled-h" className="@container flex flex-col gap-[12px]">
          <h2 id="handled-h" className="text-base/[var(--leading-snug)] font-medium text-grey-950">Handled</h2>
          <ul className="rounded-[var(--radius-card)] border border-solid border-rule bg-surface">
            {handled.map((r) => {
              const p = who(r)
              const declined = r.outcome === 'Declined'
              return (
                <li key={r.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-[16px] gap-y-[4px] border-b border-solid border-rule px-[20px] py-[14px] last:border-b-0 @3xl:grid-cols-[220px_minmax(0,1fr)_auto_72px] @3xl:gap-x-[24px]">
                  <span className="truncate text-sm/[var(--leading-relaxed)] font-medium text-grey-950">{p.name}</span>
                  <span className="figures justify-self-end text-xs text-grey-500 @3xl:order-last">{r.when}</span>
                  <span className="truncate text-sm/[var(--leading-snug)] text-grey-600">{r.kind === 'upgrade' && r.target ? `Upgrade to ${TEAM_PLANS[r.target].name}` : 'Access to shared credits'}</span>
                  <span className={`flex w-fit items-center gap-[6px] justify-self-end rounded-[var(--radius-pill)] px-[10px] text-xs/[22px] font-medium whitespace-nowrap ${declined ? 'bg-grey-100 text-grey-600' : 'bg-success-tint text-success'}`}>
                    {!declined && <Check size={13} aria-hidden />}
                    {r.outcome}
                  </span>
                </li>
              )
            })}
          </ul>
        </section>
      )}
    </div>
  )
}
