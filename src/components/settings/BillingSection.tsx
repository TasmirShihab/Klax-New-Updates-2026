import { Building2, Check } from 'lucide-react'
import { PLANS, formatCredits, member, type PlanId } from '../../lib/plans'

/** What each package is for, in a sentence a member can choose by. */
const FOR: Record<PlanId, string> = {
  starter: 'Everyday questions and short tasks',
  business: 'Daily work across several agents and apps',
  pro: 'Heavy, long-running work every day',
}

/**
 * Member · Billing. Members do not pay, so this is not a checkout: it says who
 * pays, which package they have, and lets them ask for another one. Prices
 * stay with the admin.
 */
export function BillingSection({
  pending,
  onRequestPlan,
}: {
  pending: boolean
  onRequestPlan: (plan: PlanId) => void
}) {
  const current = PLANS[member.plan]
  const order: PlanId[] = ['starter', 'business', 'pro']
  const rank = (id: PlanId) => order.indexOf(id)

  return (
    <div className="flex flex-col gap-[28px]">
      <h2 className="pr-[40px] text-[22px]/[var(--leading-snug)] font-medium text-grey-950">Billing</h2>

      {/* Who pays — the first thing a member wonders on a billing page. */}
      <div className="flex items-center gap-[14px] rounded-[var(--radius-card)] bg-grey-50 px-[20px] py-[16px]">
        <span className="flex size-[36px] shrink-0 items-center justify-center rounded-[var(--radius-control)] bg-surface text-grey-900">
          <Building2 size={18} strokeWidth={1.6} aria-hidden />
        </span>
        <p className="text-sm/[var(--leading-snug)] text-grey-600">
          <span className="font-medium text-grey-950">{member.org} pays for your Klax.</span> You don't need to add a card. Questions about
          billing go to {member.admin}.
        </p>
      </div>

      <section aria-labelledby="pkg-h" className="flex flex-col gap-[14px]">
        <div className="flex items-baseline justify-between">
          <h3 id="pkg-h" className="text-sm font-medium text-grey-950">Packages</h3>
          <span className="text-xs text-grey-500">Your admin chooses your package</span>
        </div>

        <div className="grid grid-cols-3 gap-[12px]">
          {order.map((id) => {
            const p = PLANS[id]
            const mine = id === member.plan
            const higher = rank(id) > rank(member.plan)
            return (
              <div
                key={id}
                className={`flex flex-col gap-[16px] rounded-[var(--radius-card)] border border-solid p-[20px] ${
                  mine ? 'border-grey-900 bg-surface' : 'border-rule bg-surface'
                }`}
              >
                <div className="flex min-h-[64px] flex-col gap-[4px]">
                  <div className="flex items-center justify-between gap-[8px]">
                    <span className="text-sm/[var(--leading-relaxed)] font-medium text-grey-950">{p.name}</span>
                    {mine && (
                      <span className="rounded-[var(--radius-pill)] bg-grey-900 px-[8px] py-[1px] text-xs font-medium text-white">Yours</span>
                    )}
                  </div>
                  <span className="text-xs/[var(--leading-snug)] text-grey-500">{FOR[id]}</span>
                </div>

                <dl className="figures flex flex-col gap-[8px] border-t border-solid border-rule pt-[14px] text-sm">
                  <div className="flex justify-between">
                    <dt className="text-grey-600">Per day</dt>
                    <dd className="font-medium text-grey-950">{formatCredits(p.dailyCredits)} credits</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-grey-600">Per month</dt>
                    <dd className="font-medium text-grey-950">{formatCredits(p.monthlyCredits)} credits</dd>
                  </div>
                  {higher && (
                    <p className="flex items-center gap-[6px] pt-[2px] text-xs text-grey-600">
                      <Check size={14} aria-hidden />
                      {Math.round(p.dailyCredits / current.dailyCredits)}× your daily limit
                    </p>
                  )}
                </dl>

                <div className="mt-auto">
                  {mine ? (
                    <p className="text-xs/[var(--leading-snug)] text-grey-500">Given to you by {member.admin}</p>
                  ) : higher ? (
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => onRequestPlan(id)}
                      className="h-[36px] w-full cursor-pointer rounded-[var(--radius-pill)] border border-solid border-grey-500 bg-surface text-sm font-medium text-grey-950 hover:bg-grey-50 disabled:cursor-not-allowed disabled:border-rule disabled:text-grey-500"
                    >
                      {pending ? 'Request pending' : 'Request this package'}
                    </button>
                  ) : null}
                </div>
              </div>
            )
          })}
        </div>
      </section>

      <p className="border-t border-solid border-rule pt-[16px] text-xs/[var(--leading-snug)] text-grey-500">
        Daily credits refresh every 24 hours; monthly credits on the {member.month.resetsOn.split(' ')[1]}th of each month. Extra credits from your
        admin are used only after a limit is reached.
      </p>
    </div>
  )
}
