import { AlertCircle, Clock, Sparkles } from 'lucide-react'
import { Meter } from '../admin/Meter'
import type { UsageState } from '../../lib/adminUsage'
import { PLANS, formatCredits, member } from '../../lib/plans'

function stateFor(used: number, max: number): UsageState {
  if (used >= max) return 'limit'
  if (used / max >= 0.8) return 'near'
  return 'ok'
}

/** One limit, read left to right: what it is, how full, how much is left. */
function LimitRow({
  title,
  reset,
  used,
  max,
}: {
  title: string
  reset: string
  used: number
  max: number
}) {
  const state = stateFor(used, max)
  const pct = Math.min(100, Math.round((used / max) * 100))
  return (
    <div className="grid grid-cols-[200px_minmax(0,1fr)_120px] items-center gap-[24px] py-[18px]">
      <div className="flex flex-col">
        <span className="text-sm/[var(--leading-relaxed)] font-medium text-grey-950">{title}</span>
        <span className="text-xs/[var(--leading-snug)] text-grey-500">{reset}</span>
      </div>
      <Meter value={used} max={max} state={state} label={`${title}: ${used} of ${max} credits used`} />
      <div className="figures flex flex-col items-end">
        <span className={`text-sm/[var(--leading-relaxed)] font-medium ${state === 'limit' ? 'text-alert' : 'text-grey-950'}`}>
          {state === 'limit' ? 'Limit reached' : `${pct}% used`}
        </span>
        <span className="text-xs/[var(--leading-snug)] text-grey-500">
          {formatCredits(used)} of {formatCredits(max)}
        </span>
      </div>
    </div>
  )
}

/**
 * Member · Usage. Credits only — tokens are how the model counts, not how a
 * person decides whether they can keep working. Two limits from the package,
 * the extra credits an admin may have given, and one way to ask for more.
 */
export type RequestStatus = 'none' | 'pending' | 'approved'

/** What the admin gave when they approved — sample values for the preview. */
const GRANT = { credits: 200, until: 'Nov 5' }

export function UsageSection({
  limitReached = false,
  request = 'none',
  requestKind = 'credits',
  onRequest,
  onUpgrade,
  onCancelRequest,
}: {
  limitReached?: boolean
  request?: RequestStatus
  requestKind?: 'credits' | 'upgrade'
  onRequest: () => void
  onUpgrade: () => void
  onCancelRequest: () => void
}) {
  const plan = PLANS[member.plan]
  const extra = request === 'approved' ? GRANT.credits : member.extraCredits
  /** Once extra credits arrive, a reached limit stops blocking. */
  const blocked = limitReached && request !== 'approved'
  const todayUsed = limitReached ? plan.dailyCredits : member.today.used
  const monthUsed = limitReached ? member.month.used + (plan.dailyCredits - member.today.used) : member.month.used
  const top = Math.max(...member.byAgent.map((a) => a.credits))

  return (
    <div className="flex flex-col gap-[28px]">
      <header className="flex flex-col gap-[6px] pr-[40px]">
        <h2 className="text-[22px]/[var(--leading-snug)] font-medium text-grey-950">Usage</h2>
        <p className="text-sm/[var(--leading-snug)] text-grey-500">
          You're on the <span className="font-medium text-grey-900">{plan.name}</span> package, given to you by your {member.org} admin.{' '}
          <button type="button" onClick={onUpgrade} className="cursor-pointer text-grey-900 underline underline-offset-2 hover:text-grey-950">
            Compare packages
          </button>
        </p>
      </header>

      {/* Only when the user is blocked: what happened, when it ends, and the
          one thing they can do about it right now. */}
      {request === 'pending' && (
        <div role="status" className="flex items-start gap-[12px] rounded-[var(--radius-card)] border border-solid border-rule bg-grey-50 p-[16px]">
          <Clock size={18} strokeWidth={1.8} className="mt-[2px] shrink-0 text-grey-600" aria-hidden />
          <div className="flex flex-1 flex-col gap-[2px]">
            <p className="text-sm/[var(--leading-relaxed)] font-medium text-grey-950">Waiting for {member.admin}</p>
            <p className="text-sm/[var(--leading-snug)] text-grey-600">
              You asked for {requestKind === 'upgrade' ? 'a bigger package' : 'extra credits'} 2 min ago. We'll notify you when they reply
              {limitReached ? ` — or your daily limit refreshes in ${member.today.resetsIn}.` : '.'}
            </p>
          </div>
          <button type="button" onClick={onCancelRequest} className="h-[36px] shrink-0 cursor-pointer rounded-[var(--radius-pill)] px-[14px] text-sm font-medium text-grey-900 hover:bg-grey-100">
            Cancel request
          </button>
        </div>
      )}

      {request === 'approved' && (
        <div role="status" className="flex items-start gap-[12px] rounded-[var(--radius-card)] border border-solid border-grey-200 bg-brand-50 p-[16px]">
          <Sparkles size={18} strokeWidth={1.8} className="mt-[2px] shrink-0 text-grey-950" aria-hidden />
          <div className="flex flex-1 flex-col gap-[2px]">
            <p className="text-sm/[var(--leading-relaxed)] font-medium text-grey-950">{member.admin} gave you {GRANT.credits} extra credits</p>
            <p className="text-sm/[var(--leading-snug)] text-grey-600">You can keep going. They're yours until {GRANT.until} and are used only while a limit is reached.</p>
          </div>
        </div>
      )}

      {blocked && request === 'none' && (
        <div role="status" className="flex items-start gap-[12px] rounded-[var(--radius-card)] border border-solid border-alert/20 bg-alert-tint p-[16px]">
          <AlertCircle size={18} strokeWidth={1.8} className="mt-[2px] shrink-0 text-alert" aria-hidden />
          <div className="flex flex-1 flex-col gap-[2px]">
            <p className="text-sm/[var(--leading-relaxed)] font-medium text-grey-950">You've used today's {plan.dailyCredits} credits</p>
            <p className="text-sm/[var(--leading-snug)] text-grey-600">
              They refresh in {member.today.resetsIn}. Need to finish something now? Ask your admin for extra credits.
            </p>
          </div>
          <button
            type="button"
            onClick={onRequest}
            className="h-[36px] shrink-0 cursor-pointer rounded-[var(--radius-pill)] bg-grey-950 px-[16px] text-sm font-medium text-white hover:bg-grey-800"
          >
            Request extra credits
          </button>
        </div>
      )}

      <section aria-labelledby="limits-h" className="flex flex-col">
        <h3 id="limits-h" className="text-sm font-medium text-grey-950">Your limits</h3>
        <div className="divide-y divide-rule">
          <LimitRow
            title="Daily limit"
            reset={limitReached && request === 'approved' ? 'Using extra credits now' : `Resets in ${member.today.resetsIn}`} used={todayUsed} max={plan.dailyCredits} />
          <LimitRow title="Monthly limit" reset={`Resets ${member.month.resetsOn} · ${member.month.daysLeft} days`} used={monthUsed} max={plan.monthlyCredits} />
          <div className="grid grid-cols-[200px_minmax(0,1fr)_120px] items-center gap-[24px] py-[18px]">
            <div className="flex flex-col">
              <span className="text-sm/[var(--leading-relaxed)] font-medium text-grey-950">Extra credits</span>
              <span className="text-xs/[var(--leading-snug)] text-grey-500">
                {extra ? `From ${member.admin} · until ${GRANT.until}` : 'From your admin'}
              </span>
            </div>
            <p className="text-sm/[var(--leading-snug)] text-grey-500">
              Used only after a limit is reached, so you can finish what you started.
            </p>
            <span className="figures text-right text-sm font-medium text-grey-950">
              {extra ? `${formatCredits(extra)} left` : 'None'}
            </span>
          </div>
        </div>
      </section>

      {!limitReached && request === 'none' && (
        <div className="flex items-center justify-between gap-[16px] rounded-[var(--radius-card)] bg-grey-50 px-[20px] py-[16px]">
          <div className="flex flex-col">
            <span className="text-sm/[var(--leading-relaxed)] font-medium text-grey-950">Need more?</span>
            <span className="text-sm/[var(--leading-snug)] text-grey-600">Ask your admin for extra credits or a bigger package.</span>
          </div>
          <div className="flex shrink-0 items-center gap-[8px]">
            <button type="button" onClick={onUpgrade} className="h-[36px] cursor-pointer rounded-[var(--radius-pill)] px-[14px] text-sm font-medium text-grey-900 hover:bg-grey-100">
              Request upgrade
            </button>
            <button
              type="button"
              onClick={onRequest}
              className="h-[36px] cursor-pointer rounded-[var(--radius-pill)] border border-solid border-grey-500 bg-surface px-[16px] text-sm font-medium text-grey-950 hover:bg-grey-50"
            >
              Request extra credits
            </button>
          </div>
        </div>
      )}

      {/* Where it went, in words a member uses: their agents. */}
      <section aria-labelledby="agents-h" className="flex flex-col gap-[12px]">
        <h3 id="agents-h" className="text-sm font-medium text-grey-950">This month, by agent</h3>
        <ul className="flex flex-col gap-[10px]">
          {member.byAgent.map((a) => (
            <li key={a.name} className="grid grid-cols-[200px_minmax(0,1fr)_120px] items-center gap-[24px]">
              <span className="text-sm text-grey-900">{a.name}</span>
              <div className="h-[6px] rounded-[var(--radius-pill)] bg-grey-50">
                <div className="h-full rounded-[var(--radius-pill)] bg-grey-200" style={{ width: `${(a.credits / top) * 100}%` }} />
              </div>
              <span className="figures text-right text-sm text-grey-600">{formatCredits(a.credits)} credits</span>
            </li>
          ))}
        </ul>
      </section>

      <p className="border-t border-solid border-rule pt-[16px] text-xs/[var(--leading-snug)] text-grey-500">
        Credits cover everything Klax does for you — messages, files and images. Bigger tasks use more.
      </p>
    </div>
  )
}
