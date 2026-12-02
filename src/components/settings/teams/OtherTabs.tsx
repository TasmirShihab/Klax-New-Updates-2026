import type { ReactNode } from 'react'
import { Meter } from '../../admin/Meter'
import { Avatar, quietButton } from './Popover'
import { PLAN_IDS, TEAM_PLANS, chf, costLabel, initials, num, seatPrice, unitOf, type Billing, type PlanPeriods, type Person, type PlanId } from '../../../lib/team'

function SeatBadge({ bought, free }: { bought: number; free: number }) {
  const text = !bought ? 'Not bought' : free ? `${free} free` : 'All in use'
  return <span className="figures shrink-0 rounded-[var(--radius-pill)] border border-solid border-rule px-[10px] py-[2px] text-xs font-medium text-grey-600">{text}</span>
}

/** One plan: what it costs and gives, and how many of its seats are taken. Used on Teams and Plans & Billing. */
export function PlanCard({ id, bought, free, billing, onBilling, children }: { id: PlanId; bought: number; free: number; billing: Billing; onBilling: (b: Billing) => void; children: ReactNode }) {
  const p = TEAM_PLANS[id]
  const used = bought - free
  const unit = unitOf(billing)
  return (
    <section aria-label={p.name} className="flex flex-col gap-[20px] rounded-[var(--radius-card)] border border-solid border-rule bg-surface p-[20px]">
      <div className="flex items-start justify-between gap-[12px]">
        <div className="flex min-w-0 flex-col gap-[4px]">
          <h3 className="text-base/[var(--leading-snug)] font-medium text-grey-950">{p.name}</h3>
          <p className="figures text-sm/[var(--leading-snug)] text-grey-600">
            {chf(seatPrice(id, billing))} per seat / {unit}
          </p>
        </div>
        <SeatBadge bought={bought} free={free} />
      </div>
      <BillingToggle label={`Billing period for ${p.name}`} value={billing} onChange={onBilling} />
      <dl className="figures flex flex-col gap-[8px] border-t border-solid border-rule pt-[16px] text-sm">
        <div className="flex justify-between gap-[12px]">
          <dt className="text-grey-600">Credits a day</dt>
          <dd className="text-grey-950">{num(p.dailyCredits)}</dd>
        </div>
        <div className="flex justify-between gap-[12px]">
          <dt className="text-grey-600">Credits a month</dt>
          <dd className="text-grey-950">{num(p.monthlyCredits)}</dd>
        </div>
      </dl>
      <div className="flex min-h-[44px] flex-col justify-center gap-[8px]">
        {bought ? (
          <>
            <p className="figures text-sm text-grey-950">
              {used} of {bought} {bought === 1 ? 'seat' : 'seats'} in use
            </p>
            <Meter value={used} max={bought} label={`${p.name}: ${used} of ${bought} seats in use`} />
          </>
        ) : (
          <p className="text-sm text-grey-500">No seats bought yet</p>
        )}
      </div>
      <div className="mt-auto flex items-center gap-[8px]">{children}</div>
    </section>
  )
}

/** Teams · Seats. Each plan has its own billing period, the same one as on Plans & Billing. */
export function SeatsTab({
  seats,
  free,
  periods,
  onPeriod,
  onBuy,
  onViewPeople,
}: {
  seats: Record<PlanId, number>
  free: Record<PlanId, number>
  periods: PlanPeriods
  onPeriod: (plan: PlanId, b: Billing) => void
  onBuy: (plan: PlanId) => void
  onViewPeople: (plan: PlanId) => void
}) {
  const count = PLAN_IDS.reduce((sum, id) => sum + seats[id], 0)

  return (
    <div className="flex flex-col gap-[16px]">
      <p className="figures text-sm text-grey-600">
        {num(count)} seats · <span className="font-medium text-grey-950">{costLabel(seats, periods)}</span>
      </p>
      <div className="@container">
        <div className="grid auto-rows-fr grid-cols-1 gap-[16px] @3xl:grid-cols-3">
          {PLAN_IDS.map((id) => (
            <PlanCard key={id} id={id} bought={seats[id]} free={free[id]} billing={periods[id]} onBilling={(b) => onPeriod(id, b)}>
              <button type="button" onClick={() => onBuy(id)} className="h-[38px] cursor-pointer rounded-[var(--radius-pill)] border border-solid border-grey-200 bg-surface px-[16px] text-sm font-medium text-grey-950 hover:bg-grey-50">
                Buy seats
              </button>
              {seats[id] - free[id] > 0 && (
                <button type="button" onClick={() => onViewPeople(id)} className="h-[38px] cursor-pointer rounded-[var(--radius-pill)] px-[12px] text-sm font-medium text-grey-600 hover:bg-grey-50 hover:text-grey-950">
                  View people
                </button>
              )}
            </PlanCard>
          ))}
        </div>
      </div>
    </div>
  )
}

export function BillingToggle({ label = 'Billing period', value, onChange }: { label?: string; value: Billing; onChange: (b: Billing) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex w-fit rounded-[var(--radius-pill)] bg-grey-100 p-[3px]">
      {(['monthly', 'yearly'] as const).map((b) => (
        <button
          key={b}
          type="button"
          role="radio"
          aria-checked={value === b}
          onClick={() => onChange(b)}
          className={`h-[32px] cursor-pointer rounded-[var(--radius-pill)] px-[14px] text-sm font-medium capitalize ${value === b ? 'bg-surface text-grey-950 shadow-[var(--shadow-resting)]' : 'text-grey-600 hover:text-grey-950'}`}
        >
          {b}
        </button>
      ))}
    </div>
  )
}

/** Teams · Credits. One pool for the workspace, and the people allowed to use it. */
export function CreditsTab({ people, pool, onManage, onRemove }: { people: Person[]; pool: number; onManage: () => void; onRemove: (p: Person) => void }) {
  const holders = people.filter((p) => p.creditAccess)
  const used = people.reduce((sum, p) => sum + p.creditsUsed, 0)
  const stats: [string, number][] = [
    ['Credits available', pool],
    ['Used so far', used],
    ['People with access', holders.length],
  ]
  const grid = 'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-[12px] gap-y-[8px] @xl:grid-cols-[minmax(0,1fr)_176px_88px_140px] @xl:gap-x-[16px]'

  return (
    <div className="flex flex-col gap-[24px]">
      <dl className="grid grid-cols-1 divide-y divide-rule rounded-[var(--radius-card)] border border-solid border-rule bg-surface md:grid-cols-3 md:divide-x md:divide-y-0">
        {stats.map(([k, v]) => (
          <div key={k} className="flex flex-col gap-[4px] px-[20px] py-[18px]">
            <dt className="text-sm text-grey-600">{k}</dt>
            <dd className="figures text-[length:var(--text-stat)]/[var(--leading-tight)] font-medium text-grey-950">{num(v)}</dd>
          </div>
        ))}
      </dl>
      <p className="-mt-[12px] text-sm/[var(--leading-snug)] text-grey-500">Credits are shared across your workspace and never expire. Only people with access can use them, after their plan runs out.</p>

      <section aria-labelledby="holders-h" className="flex flex-col gap-[12px]">
        <h2 id="holders-h" className="text-base/[var(--leading-snug)] font-medium text-grey-950">Who can use credits</h2>
        <div className="@container rounded-[var(--radius-card)] border border-solid border-rule bg-surface">
          <div className={`${grid} hidden rounded-t-[var(--radius-card)] border-b border-solid border-rule bg-grey-50 px-[16px] py-[12px] text-sm font-medium text-grey-600 @xl:grid`}>
            <span>Name</span>
            <span>Plan</span>
            <span className="text-right">Used</span>
            <span />
          </div>
          {holders.map((p) => (
            <div key={p.id} className={`${grid} border-b border-solid border-rule px-[16px] py-[14px] last:rounded-b-[var(--radius-card)] last:border-b-0`}>
              <div className="flex min-w-0 items-center gap-[12px]">
                <Avatar name={initials(p.name)} />
                <div className="flex min-w-0 flex-col">
                  <span className="truncate text-sm/[var(--leading-relaxed)] font-medium text-grey-950">{p.name}</span>
                  <span className="truncate text-xs/[var(--leading-snug)] text-grey-500">{p.email}</span>
                </div>
              </div>
              <span className="hidden text-sm text-grey-600 @xl:block">{p.plan ? TEAM_PLANS[p.plan].name : 'No plan'}</span>
              <span className="figures hidden text-right text-sm text-grey-950 @xl:block">{num(p.creditsUsed)}</span>
              <div className="flex items-center justify-end gap-[6px]">
                <span className="figures text-sm text-grey-950 @xl:hidden">{num(p.creditsUsed)} used</span>
                <button type="button" aria-label={`Remove credit access for ${p.name}`} onClick={() => onRemove(p)} className="h-[32px] cursor-pointer rounded-[var(--radius-control)] px-[8px] text-sm font-medium whitespace-nowrap text-grey-900 hover:bg-grey-100">
                  Remove access
                </button>
              </div>
            </div>
          ))}
          {holders.length === 0 && (
            <div className="flex flex-col items-center gap-[10px] px-[16px] py-[48px] text-center">
              <p className="text-sm text-grey-600">No one can use credits yet.</p>
              <button type="button" onClick={onManage} className={quietButton}>
                Choose people
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
