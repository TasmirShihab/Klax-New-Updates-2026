import { Wallet } from 'lucide-react'
import { PLANS, formatCredits, type PlanId } from '../../../lib/plans'
import { initials, monthlyBill, type OrgMember } from '../../../lib/org'

const ORDER: PlanId[] = ['starter', 'business', 'pro']

/**
 * Admin · Packages & credits. The two things an admin buys, side by side:
 * packages (one per person, billed monthly) and credits (bought once, kept in
 * a pool that never expires, given to the people the admin chooses).
 */
export function PackagesSection({
  seats,
  people,
  pool,
  extraUntil,
  onBuyPackages,
  onBuyCredits,
  onGive,
  onTakeBack,
}: {
  seats: Record<PlanId, number>
  people: OrgMember[]
  pool: number
  extraUntil: Record<string, string>
  onBuyPackages: () => void
  onBuyCredits: () => void
  onGive: () => void
  onTakeBack: (p: OrgMember) => void
}) {
  const holders = people.filter((p) => p.extra > 0)
  const given = holders.reduce((sum, p) => sum + p.extra, 0)

  return (
    <div className="flex flex-col gap-[32px]">
      <h2 className="pr-[40px] text-[22px]/[var(--leading-snug)] font-medium text-grey-950">Packages & credits</h2>

      {/* Credits first: it is the thing admins come back to most, mid-month. */}
      <section aria-labelledby="pool-h" className="flex flex-col gap-[14px]">
        <h3 id="pool-h" className="text-sm font-medium text-grey-950">Credit pool</h3>
        <div className="flex items-center gap-[20px] rounded-[var(--radius-card)] border border-solid border-rule p-[20px]">
          <span className="flex size-[44px] shrink-0 items-center justify-center rounded-[var(--radius-card)] bg-brand-50 text-grey-950">
            <Wallet size={20} strokeWidth={1.6} aria-hidden />
          </span>
          <div className="flex flex-1 flex-col gap-[2px]">
            <p className="figures text-grey-950">
              <span className="text-[26px]/[var(--leading-tight)] font-medium">{formatCredits(pool)}</span>
              <span className="text-sm text-grey-500"> credits to give out</span>
            </p>
            <p className="text-xs text-grey-500">
              {formatCredits(given)} given to {holders.length} {holders.length === 1 ? 'person' : 'people'} · Bought credits never expire
            </p>
          </div>
          <div className="flex shrink-0 gap-[8px]">
            <button type="button" onClick={onGive} className="h-[38px] cursor-pointer rounded-[var(--radius-pill)] border border-solid border-grey-500 px-[16px] text-sm font-medium text-grey-950 hover:bg-grey-50">
              Give credits
            </button>
            <button type="button" onClick={onBuyCredits} className="h-[38px] cursor-pointer rounded-[var(--radius-pill)] bg-grey-950 px-[16px] text-sm font-medium text-white hover:bg-grey-800">
              Buy credits
            </button>
          </div>
        </div>

        {holders.length > 0 && (
          <ul className="divide-y divide-rule rounded-[var(--radius-card)] border border-solid border-rule">
            {holders.map((p) => (
              <li key={p.id} className="flex items-center gap-[12px] px-[16px] py-[10px]">
                <span aria-hidden className="flex size-[30px] shrink-0 items-center justify-center rounded-[var(--radius-control)] border border-solid border-grey-100 bg-grey-50 text-xs font-medium text-grey-950">
                  {initials(p.name)}
                </span>
                <span className="flex-1 text-sm text-grey-950">{p.name}</span>
                <span className="figures w-[110px] text-sm text-grey-900">{formatCredits(p.extra)} credits</span>
                <span className="w-[150px] text-xs text-grey-500">{!extraUntil[p.id] || extraUntil[p.id] === 'No end date' ? 'No end date' : `Until ${extraUntil[p.id].replace(/^.*· /, '')}`}</span>
                <button type="button" onClick={() => onTakeBack(p)} className="h-[30px] cursor-pointer rounded-[var(--radius-pill)] px-[10px] text-sm text-grey-600 hover:bg-grey-100 hover:text-grey-950">
                  Take back
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="pk-h" className="flex flex-col gap-[14px]">
        <div className="flex items-baseline justify-between">
          <h3 id="pk-h" className="text-sm font-medium text-grey-950">Packages</h3>
          <span className="figures text-xs text-grey-500">CHF {formatCredits(monthlyBill(seats))} a month in total</span>
        </div>
        <div className="grid grid-cols-3 gap-[12px]">
          {ORDER.map((id) => {
            const p = PLANS[id]
            const used = people.filter((m) => m.active && m.plan === id).length
            const free = Math.max(0, seats[id] - used)
            return (
              <div key={id} className="flex flex-col gap-[14px] rounded-[var(--radius-card)] border border-solid border-rule p-[18px]">
                <div className="flex flex-col gap-[2px]">
                  <span className="text-sm font-medium text-grey-950">{p.name}</span>
                  <span className="figures text-sm text-grey-900">
                    CHF {p.price} <span className="text-xs text-grey-500">per person / month</span>
                  </span>
                </div>
                <dl className="figures flex flex-col gap-[6px] border-t border-solid border-rule pt-[12px] text-xs">
                  <div className="flex justify-between">
                    <dt className="text-grey-600">Per day</dt>
                    <dd className="text-grey-950">{formatCredits(p.dailyCredits)} credits</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-grey-600">Per month</dt>
                    <dd className="text-grey-950">{formatCredits(p.monthlyCredits)} credits</dd>
                  </div>
                </dl>
                <div className="flex flex-col gap-[6px] rounded-[var(--radius-control)] bg-grey-50 px-[12px] py-[10px]">
                  <span className="figures text-sm text-grey-950">
                    <span className="font-medium">{seats[id]}</span> bought
                  </span>
                  <span className="figures text-xs text-grey-500">
                    {used} in use · {free ? <span className="font-medium text-grey-900">{free} free to assign</span> : 'none free'}
                  </span>
                </div>
              </div>
            )
          })}
        </div>
        <div className="flex items-center justify-between rounded-[var(--radius-card)] bg-grey-50 px-[18px] py-[14px]">
          <p className="text-sm/[var(--leading-snug)] text-grey-600">Buy packages here, then assign them to people in People.</p>
          <button type="button" onClick={onBuyPackages} className="h-[36px] shrink-0 cursor-pointer rounded-[var(--radius-pill)] border border-solid border-grey-500 bg-surface px-[16px] text-sm font-medium text-grey-950 hover:bg-grey-50">
            Buy packages
          </button>
        </div>
      </section>
    </div>
  )
}
