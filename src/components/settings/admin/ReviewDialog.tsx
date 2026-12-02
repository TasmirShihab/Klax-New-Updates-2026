import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { Meter } from '../../admin/Meter'
import { CREDIT_PACK, PLANS, formatCredits, type PlanId } from '../../../lib/plans'
import { byId, initials, type OrgRequest } from '../../../lib/org'
import { describeRequest } from './OverviewSection'

export type Decision =
  | { type: 'credits'; amount: number; until: string; boughtPack: boolean }
  | { type: 'upgrade'; plan: PlanId }
  | { type: 'decline'; message: string }

const AMOUNTS = [50, 100, 200, 500]
const UNTIL = ['End of today', '7 days · Nov 5', 'End of month · Nov 30', 'No end date']

/**
 * The admin's answer to one request. Three ways to say yes-or-no — a top-up,
 * a different package, or a decline — each with only the choices it needs,
 * and a button that says exactly what will happen.
 */
export function ReviewDialog({
  request,
  pool,
  initialAmount,
  onDecide,
  onClose,
}: {
  request: OrgRequest
  pool: number
  /** Preview aid: open with a given amount selected. */
  initialAmount?: number
  onDecide: (d: Decision) => void
  onClose: () => void
}) {
  const m = byId(request.memberId)
  const plan = PLANS[m.plan]
  const first = m.name.split(' ')[0]
  const [type, setType] = useState<Decision['type']>(request.kind === 'upgrade' ? 'upgrade' : 'credits')
  const [amount, setAmount] = useState(initialAmount ?? request.amount ?? 100)
  const [until, setUntil] = useState(UNTIL[1])
  const [buyPack, setBuyPack] = useState(false)
  const upgrades = (['business', 'pro'] as PlanId[]).filter((id) => PLANS[id].price > plan.price)
  const [target, setTarget] = useState<PlanId>(request.target ?? upgrades[0])
  const [message, setMessage] = useState('')
  const dialogRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    dialogRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      onClose()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [onClose])

  const short = amount > pool
  const poolAfter = pool + (buyPack ? CREDIT_PACK.credits : 0) - amount
  const blocked = type === 'credits' && short && !buyPack
  const priceDelta = PLANS[target].price - plan.price

  const confirmLabel =
    type === 'credits'
      ? buyPack
        ? `Pay CHF ${CREDIT_PACK.price} and give ${amount}`
        : `Give ${amount} credits`
      : type === 'upgrade'
        ? `Move to ${PLANS[target].name}`
        : 'Decline request'

  const option = (id: Decision['type'], label: string) => (
    <button
      type="button"
      role="radio"
      aria-checked={type === id}
      onClick={() => setType(id)}
      className={`h-[36px] flex-1 cursor-pointer rounded-[var(--radius-pill)] text-sm font-medium transition-colors ${
        type === id ? 'bg-grey-900 text-white' : 'text-grey-600 hover:text-grey-950'
      }`}
    >
      {label}
    </button>
  )

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-grey-950/20 p-[24px]" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="review-title"
        className="relative flex max-h-full w-[600px] flex-col overflow-y-auto rounded-[var(--radius-composer)] bg-surface p-[28px] shadow-[var(--shadow-lifted)] outline-none"
      >
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="absolute top-[16px] right-[16px] flex size-[32px] cursor-pointer items-center justify-center rounded-[var(--radius-pill)] text-grey-600 hover:bg-grey-100 hover:text-grey-950"
        >
          <X size={18} aria-hidden />
        </button>

        <div className="flex items-center gap-[12px] pr-[40px]">
          <span aria-hidden className="flex size-[40px] items-center justify-center rounded-[var(--radius-control)] border border-solid border-grey-100 bg-grey-50 text-sm font-medium text-grey-950">
            {initials(m.name)}
          </span>
          <div className="flex flex-col">
            <h2 id="review-title" className="text-[length:var(--text-lg)]/[var(--leading-snug)] font-medium text-grey-950">
              {m.name} {describeRequest(request)}
            </h2>
            <p className="text-xs text-grey-500">
              {plan.name} · {request.when}
            </p>
          </div>
        </div>

        {/* Their situation, so the admin decides on facts, not on a hunch. */}
        <div className="mt-[20px] flex flex-col gap-[14px] rounded-[var(--radius-card)] bg-grey-50 p-[16px]">
          {request.note && <p className="text-sm/[var(--leading-snug)] text-grey-900">“{request.note}”</p>}
          <div className="grid grid-cols-2 gap-[20px]">
            {[
              ['Today', m.today, plan.dailyCredits],
              ['This month', m.month, plan.monthlyCredits],
            ].map(([label, used, max]) => {
              const u = used as number
              const mx = max as number
              const state = u >= mx ? 'limit' : u / mx >= 0.8 ? 'near' : 'ok'
              return (
                <div key={label as string} className="flex flex-col gap-[6px]">
                  <div className="figures flex justify-between text-xs">
                    <span className="text-grey-600">{label as string}</span>
                    <span className={state === 'limit' ? 'font-medium text-alert' : 'text-grey-900'}>
                      {formatCredits(u)} / {formatCredits(mx)}
                    </span>
                  </div>
                  <Meter value={u} max={mx} state={state} label={`${label}: ${u} of ${mx}`} />
                </div>
              )
            })}
          </div>
        </div>

        <div role="radiogroup" aria-label="Your answer" className="mt-[20px] flex gap-[4px] rounded-[var(--radius-pill)] border border-solid border-rule p-[4px]">
          {option('credits', 'Give extra credits')}
          {option('upgrade', 'Change package')}
          {option('decline', 'Decline')}
        </div>

        <div className="mt-[20px] flex min-h-[180px] flex-col gap-[16px]">
          {type === 'credits' && (
            <>
              <fieldset className="flex flex-col gap-[8px]">
                <legend className="pb-[8px] text-sm font-medium text-grey-950">How many credits?</legend>
                <div className="flex gap-[6px]">
                  {AMOUNTS.map((a) => (
                    <button
                      key={a}
                      type="button"
                      aria-pressed={amount === a}
                      onClick={() => setAmount(a)}
                      className={`figures h-[34px] min-w-[64px] cursor-pointer rounded-[var(--radius-pill)] border border-solid px-[14px] text-sm transition-colors ${
                        amount === a ? 'border-grey-900 bg-grey-900 text-white' : 'border-rule text-grey-600 hover:border-grey-200'
                      }`}
                    >
                      {a}
                    </button>
                  ))}
                </div>
              </fieldset>
              <label className="flex items-center justify-between gap-[16px]">
                <span className="text-sm font-medium text-grey-950">Available until</span>
                <select
                  value={until}
                  onChange={(e) => setUntil(e.target.value)}
                  className="h-[38px] w-[240px] cursor-pointer rounded-[var(--radius-field)] border border-solid border-rule bg-surface px-[12px] text-sm text-grey-900"
                >
                  {UNTIL.map((u) => (
                    <option key={u}>{u}</option>
                  ))}
                </select>
              </label>

              {/* Where the credits come from — and what to do when there are not enough. */}
              <div className={`flex flex-col gap-[10px] rounded-[var(--radius-card)] border border-solid p-[14px] ${short && !buyPack ? 'border-caution/40 bg-caution-tint' : 'border-rule'}`}>
                <div className="figures flex justify-between text-sm">
                  <span className="text-grey-600">From the credit pool</span>
                  <span className="text-grey-900">
                    {formatCredits(pool)} available{!blocked && <span className="text-grey-500"> → {formatCredits(poolAfter)} left</span>}
                  </span>
                </div>
                {short && (
                  <label className="flex cursor-pointer items-start gap-[10px] text-sm text-grey-900">
                    <input type="checkbox" checked={buyPack} onChange={(e) => setBuyPack(e.target.checked)} className="mt-[3px] accent-grey-900" />
                    <span>
                      <span className="font-medium">Buy {formatCredits(CREDIT_PACK.credits)} credits for CHF {CREDIT_PACK.price}</span>
                      <span className="block text-xs text-grey-600">The pool is short. What {first} doesn't use stays in the pool; bought credits never expire.</span>
                    </span>
                  </label>
                )}
              </div>
            </>
          )}

          {type === 'upgrade' && (
            <fieldset className="flex flex-col gap-[8px]">
              <legend className="pb-[8px] text-sm font-medium text-grey-950">Move {first} to</legend>
              {upgrades.map((id) => {
                const p = PLANS[id]
                return (
                  <label
                    key={id}
                    className={`flex cursor-pointer items-center justify-between rounded-[var(--radius-control)] border border-solid px-[14px] py-[12px] ${
                      target === id ? 'border-grey-900' : 'border-rule hover:border-grey-200'
                    }`}
                  >
                    <span className="flex items-center gap-[10px]">
                      <input type="radio" name="target" checked={target === id} onChange={() => setTarget(id)} className="accent-grey-900" />
                      <span className="flex flex-col">
                        <span className="text-sm font-medium text-grey-950">{p.name}</span>
                        <span className="figures text-xs text-grey-500">
                          {formatCredits(p.dailyCredits)} a day · {formatCredits(p.monthlyCredits)} a month
                        </span>
                      </span>
                    </span>
                    <span className="figures text-sm text-grey-900">CHF {p.price} / month</span>
                  </label>
                )
              })}
              <p className="text-xs/[var(--leading-snug)] text-grey-600">
                Starts now. Your next bill goes up by <span className="font-medium text-grey-950">CHF {priceDelta}</span> a month.
              </p>
            </fieldset>
          )}

          {type === 'decline' && (
            <label className="flex flex-col gap-[8px]">
              <span className="text-sm font-medium text-grey-950">
                Message to {first} <span className="font-normal text-grey-500">Optional</span>
              </span>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={4}
                placeholder={`e.g. Your daily credits refresh tonight — let's look at your package next month.`}
                className="resize-none rounded-[var(--radius-field)] border border-solid border-rule px-[14px] py-[10px] text-sm text-grey-900 outline-none placeholder:text-grey-500 focus:border-grey-400"
              />
            </label>
          )}
        </div>

        <div className="mt-[24px] flex items-center justify-between gap-[16px] border-t border-solid border-rule pt-[16px]">
          <p className="text-xs text-grey-500">{first} gets an email and a notification.</p>
          <div className="flex shrink-0 gap-[8px]">
            <button type="button" onClick={onClose} className="h-[40px] cursor-pointer rounded-[var(--radius-pill)] px-[18px] text-sm font-medium text-grey-900 hover:bg-grey-100">
              Cancel
            </button>
            <button
              type="button"
              disabled={blocked}
              onClick={() =>
                onDecide(
                  type === 'credits'
                    ? { type, amount, until, boughtPack: buyPack }
                    : type === 'upgrade'
                      ? { type, plan: target }
                      : { type, message },
                )
              }
              className={`h-[40px] cursor-pointer rounded-[var(--radius-pill)] px-[20px] text-sm font-medium whitespace-nowrap text-white disabled:cursor-not-allowed disabled:bg-grey-200 ${
                type === 'decline' ? 'bg-alert hover:bg-alert/90' : 'bg-grey-950 hover:bg-grey-800'
              }`}
            >
              {confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
