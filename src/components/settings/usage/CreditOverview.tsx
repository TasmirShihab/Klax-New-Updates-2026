import { Meter } from '../../admin/Meter'
import { statsOf } from '../../../lib/memberUsage'
import { MONTHLY_RENEWS, type MyCredits } from '../../../lib/personalUsage'
import { PLAN_IDS, TEAM_PLANS, num, type Person, type PlanId } from '../../../lib/team'

const stateOf = (used: number, max: number) => (max > 0 && used >= max ? 'limit' : max > 0 && used / max >= 0.8 ? 'near' : 'ok')

const ROW = 'grid grid-cols-1 items-center gap-x-[24px] gap-y-[8px] py-[14px] @xl:grid-cols-[minmax(0,1fr)_minmax(0,340px)]'

function Row({ name, sub, used, max }: { name: string; sub: string; used: number; max: number }) {
  return (
    <div className={ROW}>
      <div className="flex min-w-0 flex-col">
        <span className="text-sm/[var(--leading-relaxed)] font-medium text-grey-950">{name}</span>
        <span className="text-xs/[var(--leading-snug)] text-grey-500">{sub}</span>
      </div>
      {max > 0 ? (
        <div className="flex min-w-0 flex-col gap-[5px]">
          <span className="figures text-sm/[var(--leading-snug)] text-grey-900">
            {num(used)} <span className="text-xs text-grey-500">of {num(max)} used</span>
          </span>
          <Meter value={used} max={max} state={stateOf(used, max)} label={`${name}: ${used} of ${max} credits used`} />
        </div>
      ) : (
        <span className="text-sm text-grey-500">No credits</span>
      )}
    </div>
  )
}

/**
 * Every credit the organisation has this month, and how much of it people have used:
 * the seats bought on each plan added together, then each plan on its own, then the
 * shared pool, which sits apart because it never renews.
 */
export function CreditOverview({ people, mine, seats, free, pool }: { people: Person[]; mine: MyCredits; seats: Record<PlanId, number>; free: Record<PlanId, number>; pool: number }) {
  const plans = PLAN_IDS.map((id) => {
    const plan = TEAM_PLANS[id]
    const used = people.filter((p) => p.plan === id).reduce((sum, p) => sum + statsOf(p, mine).credits.month, 0)
    return { id, name: plan.name, seats: seats[id], free: free[id], per: plan.monthlyCredits, max: seats[id] * plan.monthlyCredits, used }
  })
  const total = plans.reduce((sum, p) => sum + p.max, 0)
  const used = plans.reduce((sum, p) => sum + p.used, 0)
  const sharedUsed = people.reduce((sum, p) => sum + p.creditsUsed, 0)

  return (
    <section aria-label="Credits this month" className="@container flex flex-col rounded-[var(--radius-card)] border border-solid border-rule bg-surface p-[16px] md:p-[20px]">
      <header className="flex flex-wrap items-baseline justify-between gap-x-[16px] gap-y-[2px]">
        <h2 className="text-base/[var(--leading-snug)] font-medium text-grey-950">Credits this month</h2>
        <span className="text-xs/[var(--leading-snug)] text-grey-500">Plan credits renew on {MONTHLY_RENEWS}</span>
      </header>

      <div className="flex flex-col gap-[10px] pt-[16px] pb-[18px]">
        <div className="flex flex-wrap items-baseline justify-between gap-x-[16px] gap-y-[4px]">
          <p className="figures text-grey-950">
            <span className="text-[length:var(--text-stat)]/[var(--leading-tight)] font-medium">{num(used)}</span>
            <span className="text-sm text-grey-500"> of {num(total)} plan credits used</span>
          </p>
          <span className="figures text-sm text-grey-600">{num(Math.max(total - used, 0))} left</span>
        </div>
        <Meter value={used} max={Math.max(total, 1)} state={stateOf(used, total)} label={`All plans: ${used} of ${total} credits used this month`} />
      </div>

      <div className="flex flex-col border-t border-solid border-rule">
        {plans.map((p) => (
          <div key={p.id} className="border-b border-solid border-rule">
            <Row
              name={p.name}
              sub={p.seats ? `${p.seats} ${p.seats === 1 ? 'seat' : 'seats'} × ${num(p.per)} credits${p.free ? ` · ${p.free} not assigned` : ''}` : 'No seats bought'}
              used={p.used}
              max={p.max}
            />
          </div>
        ))}
        <Row name="Shared credits" sub="Never expire. Used when someone's plan runs out" used={sharedUsed} max={pool + sharedUsed} />
      </div>
    </section>
  )
}
