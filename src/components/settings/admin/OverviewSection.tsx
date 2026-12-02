import { ArrowRight } from 'lucide-react'
import { PLANS, formatCredits } from '../../../lib/plans'
import { byId, initials, monthlyBill, orgInfo, packageCounts, people, seatTotal, type OrgRequest } from '../../../lib/org'

/** A summary card: one question, its answer, and the action that goes with it. */
function Card({
  label,
  value,
  sub,
  action,
  onAction,
}: {
  label: string
  value: React.ReactNode
  sub: React.ReactNode
  action?: string
  onAction?: () => void
}) {
  return (
    <section className="flex flex-col gap-[8px] rounded-[var(--radius-card)] border border-solid border-rule bg-surface p-[18px]">
      <h3 className="text-sm text-grey-600">{label}</h3>
      <p className="figures text-[26px]/[var(--leading-tight)] font-medium text-grey-950">{value}</p>
      <div className="text-xs/[var(--leading-snug)] text-grey-500">{sub}</div>
      {action && (
        <button type="button" onClick={onAction} className="mt-auto flex w-fit cursor-pointer items-center gap-[4px] pt-[6px] text-sm font-medium text-grey-950 hover:underline">
          {action} <ArrowRight size={14} aria-hidden />
        </button>
      )}
    </section>
  )
}

export function describeRequest(r: OrgRequest) {
  if (r.kind === 'upgrade') return `asked to move to ${PLANS[r.target!].name}`
  return r.amount ? `asked for ${r.amount} extra credits` : 'asked for extra credits'
}

/**
 * Admin · Overview. The four things an admin opens this for — what it costs,
 * who has what, what is left in the pool, and who is waiting — then the
 * waiting requests themselves, because that is usually why they came.
 */
export function OverviewSection({
  waiting,
  onSection,
  onReview,
}: {
  waiting: OrgRequest[]
  onSection: (s: 'requests' | 'people' | 'packages' | 'org-billing') => void
  onReview: (r: OrgRequest) => void
}) {
  const counts = packageCounts()
  const active = people.filter((p) => p.active).length
  const atLimit = people.filter((p) => p.active && p.today >= PLANS[p.plan].dailyCredits).length

  return (
    <div className="flex flex-col gap-[28px]">
      <header className="flex flex-col gap-[4px] pr-[40px]">
        <h2 className="text-[22px]/[var(--leading-snug)] font-medium text-grey-950">{orgInfo.name}</h2>
        <p className="text-sm text-grey-500">
          {active} active people · {people.length - active} inactive
        </p>
      </header>

      <div className="grid grid-cols-2 gap-[12px]">
        <Card
          label="Needs you"
          value={
            <>
              {waiting.length} <span className="text-sm font-normal text-grey-500">{waiting.length === 1 ? 'request' : 'requests'}</span>
            </>
          }
          sub={`${atLimit} ${atLimit === 1 ? 'person has' : 'people have'} reached today's limit`}
          action="Review requests"
          onAction={() => onSection('requests')}
        />
        <Card
          label="Credit pool"
          value={
            <>
              {formatCredits(orgInfo.pool)} <span className="text-sm font-normal text-grey-500">credits to give out</span>
            </>
          }
          sub="Bought credits never expire"
          action="Buy credits"
          onAction={() => onSection('packages')}
        />
        <Card
          label="Packages in use"
          value={
            <>
              {active} <span className="text-sm font-normal text-grey-500">people</span>
            </>
          }
          sub={counts.map(({ plan, count }) => `${plan.name} ${count}`).join(' · ')}
          action="Manage people"
          onAction={() => onSection('people')}
        />
        <Card
          label="Next bill"
          value={`CHF ${formatCredits(monthlyBill())}`}
          sub={`On ${orgInfo.nextCharge} · for ${seatTotal()} packages`}
          action="Billing"
          onAction={() => onSection('org-billing')}
        />
      </div>

      <section aria-labelledby="waiting-h" className="flex flex-col gap-[12px]">
        <div className="flex items-baseline justify-between">
          <h3 id="waiting-h" className="text-sm font-medium text-grey-950">Waiting for you</h3>
          {waiting.length > 0 && (
            <button type="button" onClick={() => onSection('requests')} className="cursor-pointer text-sm text-grey-600 hover:text-grey-950">
              See all
            </button>
          )}
        </div>
        {waiting.length === 0 ? (
          <p className="rounded-[var(--radius-card)] bg-grey-50 px-[20px] py-[18px] text-sm text-grey-600">No requests waiting. You're all caught up.</p>
        ) : (
          <ul className="divide-y divide-rule rounded-[var(--radius-card)] border border-solid border-rule">
            {waiting.map((r) => {
              const m = byId(r.memberId)
              return (
                <li key={r.id} className="flex items-center gap-[14px] px-[16px] py-[12px]">
                  <span aria-hidden className="flex size-[34px] shrink-0 items-center justify-center rounded-[var(--radius-control)] border border-solid border-grey-100 bg-grey-50 text-xs font-medium text-grey-950">
                    {initials(m.name)}
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-sm text-grey-900">
                      <span className="font-medium text-grey-950">{m.name}</span> {describeRequest(r)}
                    </span>
                    <span className="text-xs text-grey-500">
                      {PLANS[m.plan].name} · {r.reason} · {r.when}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onReview(r)}
                    className="h-[34px] shrink-0 cursor-pointer rounded-[var(--radius-pill)] border border-solid border-grey-500 bg-surface px-[14px] text-sm font-medium text-grey-950 hover:bg-grey-50"
                  >
                    Review
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}
