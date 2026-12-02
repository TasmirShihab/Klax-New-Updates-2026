import { useState } from 'react'
import { PLANS } from '../../../lib/plans'
import { byId, initials, type OrgRequest } from '../../../lib/org'
import { describeRequest } from './OverviewSection'

export type Answered = { request: OrgRequest; outcome: string }

/**
 * Admin · Requests. Each request reads as a sentence — who, what, why — with
 * the member's own words under it, so the admin can decide from the list and
 * only opens Review to choose how.
 */
export function RequestsSection({
  waiting,
  answered,
  onReview,
}: {
  waiting: OrgRequest[]
  answered: Answered[]
  onReview: (r: OrgRequest) => void
}) {
  const [tab, setTab] = useState<'waiting' | 'answered'>('waiting')

  return (
    <div className="flex flex-col gap-[20px]">
      <header className="flex flex-col gap-[4px] pr-[40px]">
        <h2 className="text-[22px]/[var(--leading-snug)] font-medium text-grey-950">Requests</h2>
        <p className="text-sm text-grey-500">People ask here when they need more credits or a bigger package.</p>
      </header>

      <div role="tablist" aria-label="Requests" className="flex w-fit gap-[4px] rounded-[var(--radius-pill)] border border-solid border-rule p-[4px]">
        {(
          [
            ['waiting', `Waiting · ${waiting.length}`],
            ['answered', `Answered · ${answered.length}`],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`h-[30px] cursor-pointer rounded-[var(--radius-pill)] px-[14px] text-sm font-medium ${
              tab === id ? 'bg-grey-900 text-white' : 'text-grey-600 hover:text-grey-950'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'waiting' ? (
        waiting.length === 0 ? (
          <p className="rounded-[var(--radius-card)] bg-grey-50 px-[20px] py-[18px] text-sm text-grey-600">No requests waiting. You're all caught up.</p>
        ) : (
          <ul className="flex flex-col gap-[10px]">
            {waiting.map((r) => {
              const m = byId(r.memberId)
              return (
                <li key={r.id} className="flex gap-[14px] rounded-[var(--radius-card)] border border-solid border-rule p-[16px]">
                  <span aria-hidden className="flex size-[36px] shrink-0 items-center justify-center rounded-[var(--radius-control)] border border-solid border-grey-100 bg-grey-50 text-xs font-medium text-grey-950">
                    {initials(m.name)}
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
                    <p className="text-sm/[var(--leading-relaxed)] text-grey-900">
                      <span className="font-medium text-grey-950">{m.name}</span> {describeRequest(r)}
                    </p>
                    <p className="text-xs text-grey-500">
                      {PLANS[m.plan].name} · {r.reason} · {r.when}
                    </p>
                    {r.note && (
                      <p className="mt-[4px] border-l-2 border-solid border-grey-200 pl-[10px] text-sm/[var(--leading-snug)] text-grey-600">“{r.note}”</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onReview(r)}
                    className="h-[34px] shrink-0 cursor-pointer self-start rounded-[var(--radius-pill)] bg-grey-950 px-[16px] text-sm font-medium text-white hover:bg-grey-800"
                  >
                    Review
                  </button>
                </li>
              )
            })}
          </ul>
        )
      ) : answered.length === 0 ? (
        <p className="rounded-[var(--radius-card)] bg-grey-50 px-[20px] py-[18px] text-sm text-grey-600">Nothing answered yet.</p>
      ) : (
        <ul className="divide-y divide-rule rounded-[var(--radius-card)] border border-solid border-rule">
          {answered.map(({ request: r, outcome }) => {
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
                  <span className="text-xs text-grey-500">{outcome} · just now</span>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
