import { useEffect, useRef, useState } from 'react'
import { MoreHorizontal, Search, UserPlus } from 'lucide-react'
import { Meter } from '../../admin/Meter'
import { PLANS, formatCredits, type PlanId } from '../../../lib/plans'
import { initials, type OrgMember } from '../../../lib/org'

type Filter = 'all' | 'limit' | 'inactive'

const atLimit = (p: OrgMember) => p.active && p.today >= PLANS[p.plan].dailyCredits

function Switch({ on, label, onChange }: { on: boolean; label: string; onChange: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={onChange}
      className={`relative h-[22px] w-[38px] shrink-0 cursor-pointer rounded-[var(--radius-pill)] transition-colors ${on ? 'bg-grey-900' : 'bg-grey-200'}`}
    >
      <span className={`absolute top-[3px] size-[16px] rounded-[var(--radius-pill)] bg-white shadow-[var(--shadow-resting)] transition-[left] ${on ? 'left-[19px]' : 'left-[3px]'}`} />
    </button>
  )
}

/** The row's overflow: actions that are not worth a column. */
function RowMenu({ person, onGive, onRemove }: { person: OrgMember; onGive: () => void; onRemove: () => void }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const close = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    window.addEventListener('pointerdown', close)
    return () => window.removeEventListener('pointerdown', close)
  }, [open])

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={`More for ${person.name}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex size-[30px] cursor-pointer items-center justify-center rounded-[var(--radius-pill)] text-grey-600 hover:bg-grey-100 hover:text-grey-950"
      >
        <MoreHorizontal size={16} aria-hidden />
      </button>
      {open && (
        <div role="menu" className="absolute top-[34px] right-0 z-10 w-[180px] rounded-[var(--radius-control)] border border-solid border-rule bg-surface p-[4px] shadow-[var(--shadow-lifted)]">
          <button type="button" role="menuitem" disabled={!person.active} onClick={() => { setOpen(false); onGive() }} className="flex h-[34px] w-full cursor-pointer items-center rounded-[var(--radius-xs)] px-[10px] text-sm text-grey-900 hover:bg-grey-50 disabled:cursor-not-allowed disabled:text-grey-500">
            Give extra credits
          </button>
          <button type="button" role="menuitem" onClick={() => { setOpen(false); onRemove() }} className="flex h-[34px] w-full cursor-pointer items-center rounded-[var(--radius-xs)] px-[10px] text-sm text-alert hover:bg-alert-tint">
            Remove from {`organisation`}
          </button>
        </div>
      )}
    </div>
  )
}

/**
 * Admin · People. Everyone in the organisation, the package each one has,
 * how much of the month they have used, and whether they can use Klax at all.
 * Changing a package or switching someone off happens in the row.
 */
export function PeopleSection({
  people,
  initialFilter = 'all',
  onAdd,
  onPlan,
  onToggle,
  onGive,
  onRemove,
}: {
  people: OrgMember[]
  initialFilter?: Filter
  onAdd: () => void
  onPlan: (p: OrgMember, plan: PlanId) => void
  onToggle: (p: OrgMember) => void
  onGive: (p: OrgMember) => void
  onRemove: (p: OrgMember) => void
}) {
  const [filter, setFilter] = useState<Filter>(initialFilter)
  const [query, setQuery] = useState('')
  const active = people.filter((p) => p.active)

  const counts: Record<Filter, number> = {
    all: people.length,
    limit: people.filter(atLimit).length,
    inactive: people.length - active.length,
  }

  const q = query.trim().toLowerCase()
  const rows = people
    .filter((p) => (filter === 'all' ? true : filter === 'limit' ? atLimit(p) : !p.active))
    .filter((p) => !q || p.name.toLowerCase().includes(q) || p.email.toLowerCase().includes(q))

  return (
    <div className="flex flex-col gap-[20px]">
      <header className="flex items-start justify-between gap-[16px] pr-[40px]">
        <div className="flex flex-col gap-[4px]">
          <h2 className="text-[22px]/[var(--leading-snug)] font-medium text-grey-950">People</h2>
          <p className="text-sm text-grey-500">
            {active.length} active · {(Object.keys(PLANS) as PlanId[]).map((id) => `${PLANS[id].name} ${active.filter((p) => p.plan === id).length}`).join(' · ')}
          </p>
        </div>
        <button type="button" onClick={onAdd} className="flex h-[38px] shrink-0 cursor-pointer items-center gap-[8px] rounded-[var(--radius-pill)] bg-grey-950 px-[16px] text-sm font-medium text-white hover:bg-grey-800">
          <UserPlus size={16} aria-hidden /> Add people
        </button>
      </header>

      <div className="flex items-center justify-between gap-[12px]">
        <div role="radiogroup" aria-label="Show" className="flex gap-[6px]">
          {(
            [
              ['all', 'Everyone'],
              ['limit', "At today's limit"],
              ['inactive', 'Inactive'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={filter === id}
              onClick={() => setFilter(id)}
              className={`flex h-[30px] cursor-pointer items-center gap-[6px] rounded-[var(--radius-pill)] border border-solid px-[12px] text-sm ${
                filter === id ? 'border-grey-900 bg-grey-900 text-white' : 'border-rule text-grey-600 hover:text-grey-950'
              }`}
            >
              {label} <span className={`figures text-xs ${filter === id ? 'text-grey-200' : 'text-grey-500'}`}>{counts[id]}</span>
            </button>
          ))}
        </div>
        <label className="flex h-[34px] w-[200px] items-center gap-[8px] rounded-[var(--radius-control)] border border-solid border-rule px-[10px] text-grey-500 focus-within:border-grey-400">
          <Search size={15} aria-hidden />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search people" aria-label="Search people" className="w-full bg-transparent text-sm text-grey-900 outline-none placeholder:text-grey-500" />
        </label>
      </div>

      <div className="rounded-[var(--radius-card)] border border-solid border-rule">
        <div className="grid grid-cols-[minmax(0,1fr)_178px_136px_48px_40px_30px] items-center gap-[10px] px-[16px] py-[10px] text-xs font-medium text-grey-500">
          <span>Name</span>
          <span>Package</span>
          <span>This month</span>
          <span className="text-right">Extra</span>
          <span>Active</span>
          <span />
        </div>
        {rows.map((p) => {
          const plan = PLANS[p.plan]
          const ratio = p.month / plan.monthlyCredits
          const state = ratio >= 1 ? 'limit' : ratio >= 0.8 ? 'near' : 'ok'
          return (
            <div
              key={p.id}
              className={`grid grid-cols-[minmax(0,1fr)_178px_136px_48px_40px_30px] items-center gap-[10px] border-t border-solid border-rule px-[16px] py-[10px] ${p.active ? '' : 'bg-grey-50'}`}
            >
              <div className="flex min-w-0 items-center gap-[10px]">
                <span aria-hidden className={`flex size-[32px] shrink-0 items-center justify-center rounded-[var(--radius-control)] border border-solid border-grey-100 text-xs font-medium ${p.active ? 'bg-grey-50 text-grey-950' : 'bg-surface text-grey-500'}`}>
                  {initials(p.name)}
                </span>
                <div className="flex min-w-0 flex-col">
                  <span className={`truncate text-sm font-medium ${p.active ? 'text-grey-950' : 'text-grey-500'}`}>{p.name}</span>
                  {!p.active ? (
                    <span className="text-xs text-grey-500">Inactive · not billed</span>
                  ) : atLimit(p) ? (
                    <span className="text-xs font-medium text-alert">At today's limit</span>
                  ) : (
                    <span className="truncate text-xs text-grey-500">{p.email}</span>
                  )}
                </div>
              </div>

              <select
                aria-label={`Package for ${p.name}`}
                value={p.plan}
                disabled={!p.active}
                onChange={(e) => onPlan(p, e.target.value as PlanId)}
                className="h-[34px] w-full cursor-pointer rounded-[var(--radius-control)] border border-solid border-rule bg-surface px-[8px] text-sm text-grey-900 disabled:cursor-not-allowed disabled:text-grey-500"
              >
                {(Object.keys(PLANS) as PlanId[]).map((id) => (
                  <option key={id} value={id}>
                    {PLANS[id].name}
                  </option>
                ))}
              </select>

              <div className="flex flex-col gap-[5px]">
                <span className="figures text-xs text-grey-600">
                  {formatCredits(p.month)} / {formatCredits(plan.monthlyCredits)}
                </span>
                <Meter value={p.active ? p.month : 0} max={plan.monthlyCredits} state={state} label={`${p.name}: ${p.month} of ${plan.monthlyCredits} this month`} />
              </div>

              <span className="figures text-right text-sm text-grey-900">{p.extra ? formatCredits(p.extra) : '—'}</span>

              <Switch on={p.active} label={`${p.name} can use Klax`} onChange={() => onToggle(p)} />

              <RowMenu person={p} onGive={() => onGive(p)} onRemove={() => onRemove(p)} />
            </div>
          )
        })}
        {rows.length === 0 && <p className="border-t border-solid border-rule px-[16px] py-[24px] text-center text-sm text-grey-500">No one here.</p>}
      </div>
    </div>
  )
}
