import { useMemo, useState } from 'react'
import { AlertTriangle, ChevronLeft, ChevronRight, Download, Info, Search } from 'lucide-react'
import { Meter } from './Meter'
import {
  INACTIVE_DAYS,
  SEAT_ALLOWANCE,
  SEAT_LABEL,
  format,
  members,
  org,
  usageState,
  type Member,
  type SeatType,
} from '../../lib/adminUsage'

type Filter = 'all' | 'limit' | 'near' | 'inactive'

const SEAT_TYPES: SeatType[] = ['full', 'dev', 'collab']

/** Seat segments step down the grey ramp, so the bar needs no legend colours. */
const seatFill: Record<SeatType, string> = {
  full: 'bg-grey-900',
  dev: 'bg-grey-500',
  collab: 'bg-grey-200',
}

function matches(member: Member, filter: Filter) {
  if (filter === 'all') return true
  if (filter === 'inactive') return member.idleDays >= INACTIVE_DAYS
  return usageState(member) === filter
}

/** A card on the summary row: a question, its answer, and one line of why. */
function Stat({ label, children, foot }: { label: string; children: React.ReactNode; foot: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-[12px] rounded-[var(--radius-card)] border border-solid border-rule bg-surface p-[20px]">
      <h3 className="text-sm/[var(--leading-snug)] text-grey-600">{label}</h3>
      {children}
      <div className="text-xs/[var(--leading-snug)] text-grey-500">{foot}</div>
    </section>
  )
}

/**
 * Usage · Organization — the admin's view: who is using the organisation's AI,
 * how close each person is to their seat's allowance, and how many seats are
 * left to give.
 *
 * Calm by default, like the rest of Klax: greys on near-white, one ink action
 * (Add credits), and colour only on the members who need the admin.
 */
export function OrgUsage() {
  const [filter, setFilter] = useState<Filter>('all')
  const [seat, setSeat] = useState<SeatType | 'any'>('any')
  const [query, setQuery] = useState('')

  const allowance = members.reduce((sum, m) => sum + SEAT_ALLOWANCE[m.seat], 0)
  const used = members.reduce((sum, m) => sum + m.used, 0)
  const assigned = Object.fromEntries(
    SEAT_TYPES.map((type) => [type, members.filter((m) => m.seat === type).length]),
  ) as Record<SeatType, number>
  const purchased = SEAT_TYPES.reduce((sum, type) => sum + org.seatsPurchased[type], 0)
  const assignedTotal = members.length

  const counts: Record<Filter, number> = {
    all: members.length,
    limit: members.filter((m) => matches(m, 'limit')).length,
    near: members.filter((m) => matches(m, 'near')).length,
    inactive: members.filter((m) => matches(m, 'inactive')).length,
  }

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    return members
      .filter((m) => matches(m, filter))
      .filter((m) => seat === 'any' || m.seat === seat)
      .filter((m) => !q || m.name.toLowerCase().includes(q) || m.email.toLowerCase().includes(q))
      .sort((a, b) => b.used / SEAT_ALLOWANCE[b.seat] - a.used / SEAT_ALLOWANCE[a.seat])
  }, [filter, seat, query])

  const filters: { id: Filter; label: string }[] = [
    { id: 'all', label: 'Everyone' },
    { id: 'limit', label: 'Out of credits' },
    { id: 'near', label: 'Near limit' },
    { id: 'inactive', label: 'Inactive' },
  ]

  return (
    <div className="flex flex-col gap-[32px]">
            {/* The organisation's cycle, not the member's week, governs seat
                credits — so this tab carries its own period, and the one
                committing action. */}
            <div className="flex items-center justify-between gap-[24px]">
              <p className="flex items-center gap-[6px] text-sm/[var(--leading-snug)] text-grey-500">
                <Info size={16} strokeWidth={1.6} aria-hidden />
                Credits used in betas are not included.
              </p>
              <div className="flex items-center gap-[12px]">
                <div className="flex h-[40px] items-center rounded-[var(--radius-control)] border border-solid border-rule bg-surface">
                  <button type="button" aria-label="Previous cycle" className="flex size-[38px] cursor-pointer items-center justify-center text-grey-600 hover:text-grey-950">
                    <ChevronLeft size={16} aria-hidden />
                  </button>
                  <span className="figures px-[4px] text-sm/[var(--leading-snug)] font-medium text-grey-900">{org.cycle}</span>
                  <button type="button" aria-label="Next cycle" disabled className="flex size-[38px] cursor-not-allowed items-center justify-center text-grey-200">
                    <ChevronRight size={16} aria-hidden />
                  </button>
                </div>
                <button
                  type="button"
                  aria-label="Export usage as CSV"
                  title="Export usage as CSV"
                  className="flex size-[40px] cursor-pointer items-center justify-center rounded-[var(--radius-control)] border border-solid border-rule bg-surface text-grey-600 hover:bg-grey-50 hover:text-grey-950"
                >
                  <Download size={18} strokeWidth={1.6} aria-hidden />
                </button>
                <button
                  type="button"
                  className="h-[40px] cursor-pointer rounded-[var(--radius-pill)] bg-grey-950 px-[20px] text-sm/[var(--leading-snug)] font-medium text-white transition-colors hover:bg-grey-800"
                >
                  Add credits
                </button>
              </div>
            </div>

            {/* Only present when someone is blocked: an admin opens this screen
                to find out who needs them, so that answer comes first. */}
            {counts.limit > 0 && (
              <div role="status" className="flex items-center gap-[12px] rounded-[var(--radius-card)] border border-solid border-alert/20 bg-alert-tint px-[16px] py-[12px]">
                <AlertTriangle size={18} strokeWidth={1.8} className="shrink-0 text-alert" aria-hidden />
                <p className="flex-1 text-sm/[var(--leading-snug)] text-grey-900">
                  <span className="font-medium text-alert">
                    {counts.limit} {counts.limit === 1 ? 'person is' : 'people are'} out of credits.
                  </span>{' '}
                  They can't use AI until you add credits or the cycle resets on {org.resetDate}.
                </p>
                <button
                  type="button"
                  onClick={() => setFilter('limit')}
                  className="h-[32px] cursor-pointer rounded-[var(--radius-pill)] border border-solid border-alert/30 bg-surface px-[14px] text-sm font-medium text-alert hover:bg-alert-tint"
                >
                  Review
                </button>
              </div>
            )}

            {/* The four questions an admin arrives with. */}
            <div className="grid grid-cols-4 gap-[16px]">
              <Stat
                label="Credits used"
                foot={`${Math.round((used / allowance) * 100)}% of this cycle's allowance`}
              >
                <p className="figures text-grey-950">
                  <span className="text-[28px]/[var(--leading-tight)] font-medium">{format(used)}</span>
                  <span className="text-sm text-grey-500"> / {format(allowance)}</span>
                </p>
                <Meter value={used} max={allowance} pct={false} label="Organisation credits used" />
              </Stat>

              <Stat
                label="People using AI credits"
                foot={
                  <span className="flex flex-wrap gap-x-[10px]">
                    {SEAT_TYPES.map((type) => (
                      <span key={type} className="flex items-center gap-[5px] whitespace-nowrap">
                        <span aria-hidden className={`size-[8px] rounded-[var(--radius-pill)] ${seatFill[type]}`} />
                        {SEAT_LABEL[type]} {assigned[type]}/{org.seatsPurchased[type]}
                      </span>
                    ))}
                  </span>
                }
              >
                <p className="figures text-grey-950">
                  <span className="text-[28px]/[var(--leading-tight)] font-medium">{assignedTotal}</span>
                  <span className="text-sm text-grey-500"> of {purchased} seats · {purchased - assignedTotal} free</span>
                </p>
                <div aria-hidden className="flex h-[6px] w-full gap-[2px] overflow-hidden rounded-[var(--radius-pill)] bg-grey-100">
                  {SEAT_TYPES.map((type) => (
                    <div key={type} className={seatFill[type]} style={{ width: `${(assigned[type] / purchased) * 100}%` }} />
                  ))}
                </div>
              </Stat>

              <Stat label="People at seat credit limit" foot={`${counts.near} near limit · seat credits reset each month`}>
                <p className="figures text-grey-950">
                  <span className={`text-[28px]/[var(--leading-tight)] font-medium ${counts.limit ? 'text-alert' : ''}`}>
                    {counts.limit}
                  </span>
                  <span className="text-sm text-grey-500"> / {assignedTotal} people</span>
                </p>
                <div className="h-[6px]" />
              </Stat>

              <Stat label="Days until credit reset" foot={`Reset: ${org.resetDate}`}>
                <p className="figures text-grey-950">
                  <span className="text-[28px]/[var(--leading-tight)] font-medium">{org.daysToReset}</span>
                  <span className="text-sm text-grey-500"> days</span>
                </p>
                <div className="h-[6px]" />
              </Stat>
            </div>

            {/* Members */}
            <section aria-labelledby="members-heading" className="flex flex-col gap-[16px]">
              <div className="flex items-center justify-between gap-[16px]">
                <h2 id="members-heading" className="text-[length:var(--text-lg)]/[var(--leading-snug)] font-medium text-grey-950">
                  People
                </h2>
                <div className="flex items-center gap-[12px]">
                  <label className="flex h-[38px] w-[260px] items-center gap-[8px] rounded-[var(--radius-control)] border border-solid border-rule bg-surface px-[12px] text-grey-500 focus-within:border-grey-400">
                    <Search size={16} aria-hidden />
                    <input
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Search people"
                      aria-label="Search people"
                      className="w-full bg-transparent text-sm text-grey-900 outline-none placeholder:text-grey-500"
                    />
                  </label>
                  <select
                    value={seat}
                    onChange={(e) => setSeat(e.target.value as SeatType | 'any')}
                    aria-label="Seat type"
                    className="h-[38px] cursor-pointer rounded-[var(--radius-control)] border border-solid border-rule bg-surface px-[12px] text-sm text-grey-900"
                  >
                    <option value="any">All seat types</option>
                    {SEAT_TYPES.map((type) => (
                      <option key={type} value={type}>{SEAT_LABEL[type]} seat</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Same segmented idiom as the composer's run mode: every answer
                  is worth reading, so none hides behind a menu. */}
              <div role="radiogroup" aria-label="Show" className="flex gap-[6px]">
                {filters.map(({ id, label }) => {
                  const on = filter === id
                  return (
                    <button
                      key={id}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => setFilter(id)}
                      className={`flex h-[32px] cursor-pointer items-center gap-[6px] rounded-[var(--radius-pill)] border border-solid px-[12px] text-sm transition-colors ${
                        on ? 'border-grey-900 bg-grey-900 text-white' : 'border-rule bg-surface text-grey-600 hover:text-grey-950'
                      }`}
                    >
                      {label}
                      <span className={`figures text-xs ${on ? 'text-grey-200' : 'text-grey-500'}`}>{counts[id]}</span>
                    </button>
                  )
                })}
              </div>

              <div className="overflow-hidden rounded-[var(--radius-card)] border border-solid border-rule bg-surface">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="text-xs/[var(--leading-snug)] text-grey-500">
                      <th scope="col" className="px-[20px] py-[12px] font-medium">Name</th>
                      <th scope="col" className="w-[110px] px-[12px] py-[12px] font-medium">Seat</th>
                      <th scope="col" className="w-[300px] px-[12px] py-[12px] font-medium">Credits this cycle</th>
                      <th scope="col" className="w-[120px] px-[12px] py-[12px] font-medium">Daily limit</th>
                      <th scope="col" className="w-[130px] px-[12px] py-[12px] font-medium">Last active</th>
                      <th scope="col" className="w-[52px]"><span className="sr-only">Open</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((m) => {
                      const state = usageState(m)
                      const max = SEAT_ALLOWANCE[m.seat]
                      const idle = m.idleDays >= INACTIVE_DAYS
                      return (
                        <tr key={m.id} className="group border-t border-solid border-rule transition-colors hover:bg-grey-50">
                          <td className="px-[20px] py-[14px]">
                            <div className="flex items-center gap-[12px]">
                              <span
                                aria-hidden
                                className="flex size-[36px] shrink-0 items-center justify-center rounded-[var(--radius-control)] border border-solid border-grey-100 bg-grey-50 text-sm font-medium text-grey-900"
                              >
                                {m.name.split(' ').map((p) => p[0]).join('').slice(0, 2)}
                              </span>
                              <div className="flex min-w-0 flex-col">
                                <span className="truncate text-sm/[var(--leading-relaxed)] font-medium text-grey-950">{m.name}</span>
                                <span className="truncate text-xs/[var(--leading-snug)] text-grey-500">{m.email}</span>
                              </div>
                            </div>
                          </td>
                          <td className="px-[12px] py-[14px]">
                            <span className="rounded-[var(--radius-pill)] border border-solid border-rule px-[10px] py-[2px] text-xs text-grey-600">
                              {SEAT_LABEL[m.seat]}
                            </span>
                          </td>
                          <td className="px-[12px] py-[14px]">
                            <div className="flex flex-col gap-[6px]">
                              <div className="figures flex items-baseline justify-between text-xs/[var(--leading-snug)]">
                                <span className="text-grey-900">
                                  <span className="font-medium">{format(m.used)}</span>
                                  <span className="text-grey-500"> / {format(max)}</span>
                                </span>
                                {state === 'limit' && <span className="font-medium text-alert">Out of credits</span>}
                              </div>
                              <Meter value={m.used} max={max} state={state} label={`${m.name}: ${format(m.used)} of ${format(max)} credits`} />
                            </div>
                          </td>
                          <td className="figures px-[12px] py-[14px] text-sm text-grey-600">
                            {m.dailyLimit ? format(m.dailyLimit) : 'None'}
                          </td>
                          <td className="px-[12px] py-[14px] text-sm text-grey-600">
                            {m.lastActive}
                            {idle && <span className="block text-xs text-caution">Inactive</span>}
                          </td>
                          <td className="pr-[12px]">
                            <button
                              type="button"
                              aria-label={`Open ${m.name}`}
                              className="flex size-[32px] cursor-pointer items-center justify-center rounded-[var(--radius-pill)] text-grey-500 group-hover:text-grey-950 hover:bg-grey-100"
                            >
                              <ChevronRight size={18} aria-hidden />
                            </button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
                {rows.length === 0 && (
                  <p className="border-t border-solid border-rule px-[20px] py-[32px] text-center text-sm text-grey-500">
                    No one matches these filters.
                  </p>
                )}
              </div>
            </section>
    </div>
  )
}
