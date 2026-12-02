import { useEffect, useRef, useState } from 'react'
import { Check, X } from 'lucide-react'
import { PLANS, formatCredits, member, type PlanId } from '../../lib/plans'

export type RequestKind = 'credits' | 'upgrade'

/** Amounts a member can suggest; the admin decides the real number. */
const AMOUNTS: (number | 'admin')[] = [50, 100, 200, 'admin']

/**
 * The member's ask. Two answers to "I need more": a top-up to finish what
 * they are doing, or a bigger package for good. Members never see prices —
 * they do not pay — so each choice is described by what it lets them do.
 */
export function RequestDialog({
  sent,
  initialKind = 'credits',
  initialTarget,
  onSend,
  onClose,
}: {
  sent: boolean
  initialKind?: RequestKind
  /** The package to preselect when the request starts from Billing. */
  initialTarget?: PlanId
  onSend: (kind: RequestKind) => void
  onClose: () => void
}) {
  const [kind, setKind] = useState<RequestKind>(initialKind)
  const [amount, setAmount] = useState<number | 'admin'>('admin')
  const upgrades = (['business', 'pro'] as PlanId[]).filter((id) => id !== member.plan)
  const [target, setTarget] = useState<PlanId>(initialTarget ?? upgrades[0])
  const [note, setNote] = useState('')
  const firstRef = useRef<HTMLButtonElement>(null)
  /** Focus lands on the window itself, not on a choice — opening it is not a selection. */
  const dialogRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    ;(sent ? firstRef.current : dialogRef.current)?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      onClose()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [onClose, sent])

  const choice = (id: RequestKind, title: string, body: string) => {
    const on = kind === id
    return (
      <button
        type="button"
        role="radio"
        aria-checked={on}
        onClick={() => setKind(id)}
        className={`flex flex-1 cursor-pointer items-start gap-[12px] rounded-[var(--radius-card)] border border-solid p-[16px] text-left transition-colors ${
          on ? 'border-grey-900 bg-surface' : 'border-rule bg-surface hover:border-grey-200'
        }`}
      >
        <span
          aria-hidden
          className={`mt-[2px] flex size-[18px] shrink-0 items-center justify-center rounded-[var(--radius-pill)] border border-solid ${
            on ? 'border-grey-900 bg-grey-900' : 'border-grey-200'
          }`}
        >
          {on && <span className="size-[6px] rounded-[var(--radius-pill)] bg-white" />}
        </span>
        <span className="flex flex-col gap-[2px]">
          <span className="text-sm/[var(--leading-relaxed)] font-medium text-grey-950">{title}</span>
          <span className="text-xs/[var(--leading-snug)] text-grey-500">{body}</span>
        </span>
      </button>
    )
  }

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-grey-950/20 p-[24px]" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="request-title" className="relative w-[560px] rounded-[var(--radius-composer)] outline-none bg-surface p-[28px] shadow-[var(--shadow-lifted)]">
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="absolute top-[16px] right-[16px] flex size-[32px] cursor-pointer items-center justify-center rounded-[var(--radius-pill)] text-grey-600 hover:bg-grey-100 hover:text-grey-950"
        >
          <X size={18} aria-hidden />
        </button>

        {sent ? (
          <div className="flex flex-col items-center gap-[12px] py-[12px] text-center">
            <span className="flex size-[48px] items-center justify-center rounded-[var(--radius-pill)] bg-grey-50 text-grey-950">
              <Check size={22} strokeWidth={2} aria-hidden />
            </span>
            <h2 id="request-title" className="text-[length:var(--text-lg)]/[var(--leading-snug)] font-medium text-grey-950">Request sent</h2>
            <p className="max-w-[380px] text-sm/[var(--leading-relaxed)] text-grey-600">
              {member.admin} will get an email and a notification. We'll let you know as soon as they reply. Your daily
              limit refreshes in {member.today.resetsIn} either way.
            </p>
            <button
              ref={firstRef}
              type="button"
              onClick={onClose}
              className="mt-[8px] h-[40px] cursor-pointer rounded-[var(--radius-pill)] bg-grey-950 px-[24px] text-sm font-medium text-white hover:bg-grey-800"
            >
              Done
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-[20px]">
            <div className="flex flex-col gap-[4px] pr-[32px]">
              <h2 id="request-title" className="text-[length:var(--text-lg)]/[var(--leading-snug)] font-medium text-grey-950">
                Ask your admin for more
              </h2>
              <p className="text-sm/[var(--leading-snug)] text-grey-500">Your request goes to {member.admin}, your {member.org} admin.</p>
            </div>

            <div role="radiogroup" aria-label="What do you need?" className="flex gap-[10px]">
              {choice('credits', 'Extra credits', 'To finish what you are working on. Your package stays the same.')}
              {choice('upgrade', 'A bigger package', 'Higher daily and monthly limits from now on.')}
            </div>

            {kind === 'credits' ? (
              <fieldset className="flex flex-col gap-[8px]">
                <legend className="pb-[8px] text-sm font-medium text-grey-950">How many credits?</legend>
                <div className="flex flex-wrap gap-[6px]">
                  {AMOUNTS.map((a) => {
                    const on = amount === a
                    return (
                      <button
                        key={a}
                        type="button"
                        aria-pressed={on}
                        onClick={() => setAmount(a)}
                        className={`h-[34px] cursor-pointer rounded-[var(--radius-pill)] border border-solid px-[14px] text-sm whitespace-nowrap transition-colors ${
                          on ? 'border-grey-900 bg-grey-900 text-white' : 'border-rule bg-surface text-grey-600 hover:border-grey-200'
                        }`}
                      >
                        {a === 'admin' ? 'Let my admin decide' : a}
                      </button>
                    )
                  })}
                </div>
              </fieldset>
            ) : (
              <fieldset className="flex flex-col gap-[8px]">
                <legend className="pb-[8px] text-sm font-medium text-grey-950">Which package?</legend>
                {upgrades.map((id) => {
                  const p = PLANS[id]
                  const on = target === id
                  return (
                    <label
                      key={id}
                      className={`flex cursor-pointer items-center justify-between rounded-[var(--radius-control)] border border-solid px-[14px] py-[10px] ${
                        on ? 'border-grey-900' : 'border-rule hover:border-grey-200'
                      }`}
                    >
                      <span className="flex items-center gap-[10px]">
                        <input type="radio" name="target" checked={on} onChange={() => setTarget(id)} className="accent-grey-900" />
                        <span className="text-sm font-medium text-grey-950">{p.name}</span>
                      </span>
                      <span className="figures text-xs text-grey-500">
                        {formatCredits(p.dailyCredits)} a day · {formatCredits(p.monthlyCredits)} a month
                      </span>
                    </label>
                  )
                })}
                <p className="text-xs text-grey-500">
                  You have {formatCredits(PLANS[member.plan].dailyCredits)} a day and {formatCredits(PLANS[member.plan].monthlyCredits)} a month on {PLANS[member.plan].name}.
                </p>
              </fieldset>
            )}

            <label className="flex flex-col gap-[8px]">
              <span className="text-sm font-medium text-grey-950">
                What are you working on? <span className="font-normal text-grey-500">Optional</span>
              </span>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={3}
                placeholder="e.g. Finishing the Q4 outreach list for the sales team"
                className="resize-none rounded-[var(--radius-field)] border border-solid border-rule bg-surface px-[14px] py-[10px] text-sm text-grey-900 outline-none placeholder:text-grey-500 focus:border-grey-400"
              />
            </label>

            <div className="flex justify-end gap-[8px] pt-[4px]">
              <button type="button" onClick={onClose} className="h-[40px] cursor-pointer rounded-[var(--radius-pill)] px-[18px] text-sm font-medium text-grey-900 hover:bg-grey-100">
                Cancel
              </button>
              <button
                type="button"
                onClick={() => onSend(kind)}
                className="h-[40px] cursor-pointer rounded-[var(--radius-pill)] bg-grey-950 px-[20px] text-sm font-medium text-white hover:bg-grey-800"
              >
                Send request
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
