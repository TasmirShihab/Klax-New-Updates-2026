import { useRef, useState } from 'react'
import { CreditCard, Lock, Minus, Plus, TicketPercent } from 'lucide-react'
import { Dialog, buttonOutline, buttonPrimary, buttonQuiet } from '../Dialog'
import { BillingFields, Field, Steps, fieldInput, hasBillingDetails, useBillingForm } from '../billing/BillingForm'
import { COUPON_LENGTH, CREDITS_PER_CHF, PLANS, SAMPLE_COUPONS, TOP_UPS, TOP_UP_MAX, TOP_UP_MIN, formatCredits, type PlanId } from '../../../lib/plans'
import type { BillingDetails } from '../../../lib/team'
import { initials, monthlyBill, orgInfo, type OrgMember } from '../../../lib/org'

/**
 * Eight single-character boxes, split 4–4 like the printed code. Typing moves on,
 * Backspace moves back, and pasting a whole code fills every box at once.
 */
function CouponInput({ value, invalid, onChange, onSubmit }: { value: string[]; invalid: boolean; onChange: (v: string[]) => void; onSubmit: () => void }) {
  const refs = useRef<(HTMLInputElement | null)[]>([])
  const clean = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '')
  const focus = (i: number) => refs.current[Math.max(0, Math.min(COUPON_LENGTH - 1, i))]?.focus()

  function put(i: number, raw: string) {
    const chars = clean(raw).split('')
    if (!chars.length) return
    const next = [...value]
    chars.slice(0, COUPON_LENGTH - i).forEach((c, k) => (next[i + k] = c))
    onChange(next)
    focus(i + chars.length)
  }

  const box = (i: number) => (
    <input
      key={i}
      ref={(el) => {
        refs.current[i] = el
      }}
      value={value[i]}
      aria-label={`Coupon character ${i + 1} of ${COUPON_LENGTH}`}
      autoComplete="off"
      spellCheck={false}
      maxLength={1}
      onFocus={(e) => e.target.select()}
      onChange={(e) => {
        if (e.target.value === '') {
          const next = [...value]
          next[i] = ''
          onChange(next)
        } else put(i, e.target.value)
      }}
      onPaste={(e) => {
        e.preventDefault()
        put(0, e.clipboardData.getData('text'))
      }}
      onKeyDown={(e) => {
        if (e.key === 'Backspace' && !value[i]) focus(i - 1)
        else if (e.key === 'ArrowLeft') focus(i - 1)
        else if (e.key === 'ArrowRight') focus(i + 1)
        else if (e.key === 'Enter') onSubmit()
      }}
      className={`figures h-[44px] w-[38px] min-w-0 rounded-[var(--radius-field)] border border-solid bg-surface text-center text-sm font-medium text-grey-950 uppercase outline-none focus:border-grey-950 ${invalid ? 'border-alert' : 'border-rule'}`}
    />
  )

  return (
    <div role="group" aria-label="Coupon code" className="flex items-center gap-[6px]">
      {[0, 1, 2, 3].map(box)}
      <span aria-hidden className="px-[2px] text-grey-400">
        –
      </span>
      {[4, 5, 6, 7].map(box)}
    </div>
  )
}

const emptyCode = () => Array<string>(COUPON_LENGTH).fill('')
const showCode = (code: string) => `${code.slice(0, 4)}-${code.slice(4)}`

/**
 * Admin · Buy credits. Pick a top-up or type an amount (CHF 1 = 100 credits), add
 * a coupon if there is one, and see what lands in the pool before paying.
 * With a saved card it pays here; without one it goes on to checkout. If there are
 * no billing details yet, a second step asks for them first, since they go on the
 * invoice.
 */
export function BuyCreditsDialog({
  pool,
  card,
  cardExpiry,
  details,
  contact,
  onBuy,
  onClose,
}: {
  pool: number
  /** Empty when no card is saved. */
  card: string
  cardExpiry?: string
  details: BillingDetails
  contact: string
  onBuy: (credits: number, price: number, details?: BillingDetails) => void
  onClose: () => void
}) {
  const [preset, setPreset] = useState<number | null>(TOP_UPS[0])
  const [typed, setTyped] = useState('')
  const [tried, setTried] = useState(false)
  const [couponOpen, setCouponOpen] = useState(false)
  const [code, setCode] = useState<string[]>(emptyCode)
  const [couponError, setCouponError] = useState('')
  const [coupon, setCoupon] = useState<{ code: string; credits: number } | null>(null)
  const [step, setStep] = useState<1 | 2>(1)
  const billing = useBillingForm(details, contact)
  const needsDetails = !hasBillingDetails(details)

  const amount = preset ?? (typed ? Number(typed) : 0)
  const amountError =
    preset === null && (tried || typed) && (!Number.isInteger(amount) || amount < TOP_UP_MIN || amount > TOP_UP_MAX)
      ? `Enter a whole amount from CHF ${TOP_UP_MIN} to CHF ${formatCredits(TOP_UP_MAX)}`
      : ''
  const amountOk = Number.isInteger(amount) && amount >= TOP_UP_MIN && amount <= TOP_UP_MAX
  const credits = amountOk ? amount * CREDITS_PER_CHF : 0
  const total = credits + (coupon?.credits ?? 0)
  const pay = card ? `Pay CHF ${formatCredits(amount)}` : 'Continue to checkout'

  function redeem() {
    const entered = code.join('')
    if (entered.length < COUPON_LENGTH) return setCouponError(`Enter all ${COUPON_LENGTH} characters`)
    const bonus = SAMPLE_COUPONS[entered]
    if (!bonus) return setCouponError("This code isn't valid or has expired. Check it and try again.")
    setCoupon({ code: entered, credits: bonus })
    setCouponError('')
  }

  function next() {
    setTried(true)
    if (!amountOk) return
    if (needsDetails) setStep(2)
    else onBuy(total, amount)
  }

  function finish() {
    const saved = billing.submit()
    if (saved) onBuy(total, amount, saved)
  }

  const summary = (
    <dl className="figures flex flex-col rounded-[var(--radius-card)] border border-solid border-rule text-sm/[var(--leading-snug)]">
      <div className="flex flex-col gap-[8px] px-[16px] py-[14px]">
        <div className="flex justify-between gap-[16px]">
          <dt className="text-grey-600">Credits</dt>
          <dd className="text-grey-950">{formatCredits(credits)}</dd>
        </div>
        {coupon && (
          <div className="flex justify-between gap-[16px]">
            <dt className="text-grey-600">Coupon {showCode(coupon.code)}</dt>
            <dd className="text-success">+{formatCredits(coupon.credits)}</dd>
          </div>
        )}
        <div className="flex justify-between gap-[16px]">
          <dt className="text-grey-600">Pool after</dt>
          <dd className="text-grey-950">{formatCredits(pool + total)}</dd>
        </div>
      </div>
      <div className="flex justify-between gap-[16px] border-t border-solid border-rule px-[16px] py-[12px]">
        <dt className="font-medium text-grey-950">Due now</dt>
        <dd className="font-medium text-grey-950">CHF {formatCredits(amountOk ? amount : 0)}</dd>
      </div>
    </dl>
  )

  const payWith = card ? (
    <div className="flex items-center gap-[12px] rounded-[var(--radius-control)] border border-solid border-rule px-[14px] py-[10px]">
      <CreditCard size={16} strokeWidth={1.6} className="shrink-0 text-grey-900" aria-hidden />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-sm text-grey-950">{card}</span>
        {cardExpiry && <span className="figures text-xs text-grey-500">Expires {cardExpiry}</span>}
      </span>
      <span className="text-xs text-grey-500">Change it in Plans & Billing</span>
    </div>
  ) : (
    <p className="flex items-start gap-[8px] text-xs/[var(--leading-snug)] text-grey-600">
      <Lock size={14} aria-hidden className="mt-[1px] shrink-0" /> No card saved yet. You'll enter one on the next page and can save it for next time.
    </p>
  )

  if (step === 2) {
    return (
      <Dialog
        eyebrow="Step 2 of 2"
        title="Billing details"
        subtitle="They go on your invoice and are saved when you pay, so you only enter them once."
        onClose={onClose}
        footer={
          <>
            <button type="button" onClick={() => setStep(1)} className={`${buttonOutline} mr-auto`}>
              Back
            </button>
            <button type="button" onClick={finish} className={buttonPrimary}>
              {pay}
            </button>
          </>
        }
      >
        <Steps at={2} />
        <BillingFields form={billing} heading={false} />
        {summary}
        {payWith}
      </Dialog>
    )
  }

  return (
    <Dialog
      eyebrow={needsDetails ? 'Step 1 of 2' : undefined}
      title="Buy credits"
      subtitle={`CHF 1 = ${CREDITS_PER_CHF} credits. They go into your team's pool and never expire.`}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={buttonQuiet}>
            Cancel
          </button>
          <button type="button" onClick={next} className={buttonPrimary}>
            {needsDetails ? 'Continue' : pay}
          </button>
        </>
      }
    >
      {needsDetails && <Steps at={1} />}

      <fieldset className="flex flex-col gap-[10px]">
        <legend className="pb-[10px] text-sm font-medium text-grey-950">Amount</legend>
        <div role="radiogroup" aria-label="Top-up amount" className="grid grid-cols-2 gap-[8px] sm:grid-cols-4">
          {TOP_UPS.map((chf) => {
            const on = preset === chf
            return (
              <button
                key={chf}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => {
                  setPreset(chf)
                  setTyped('')
                }}
                className={`flex cursor-pointer flex-col items-center gap-[2px] rounded-[var(--radius-card)] border border-solid px-[8px] py-[12px] ${on ? 'border-grey-950 bg-grey-50' : 'border-rule hover:border-grey-400'}`}
              >
                <span className="figures text-base/[var(--leading-snug)] font-medium text-grey-950">CHF {chf}</span>
                <span className="figures text-xs text-grey-500">{formatCredits(chf * CREDITS_PER_CHF)} credits</span>
              </button>
            )
          })}
        </div>
      </fieldset>

      <Field label="Or enter another amount" error={amountError} hint={`Whole francs, CHF ${TOP_UP_MIN} to CHF ${formatCredits(TOP_UP_MAX)}`}>
        <span className="relative flex items-center">
          <span aria-hidden className="pointer-events-none absolute left-[14px] text-sm text-grey-500">
            CHF
          </span>
          <input
            value={typed}
            inputMode="numeric"
            placeholder="0"
            onChange={(e) => {
              setTyped(e.target.value.replace(/[^\d]/g, '').slice(0, 6))
              setPreset(null)
            }}
            className={`${fieldInput(!!amountError)} figures pr-[132px] pl-[52px]`}
          />
          {preset === null && typed && amountOk && (
            <span className="figures pointer-events-none absolute right-[14px] text-sm text-grey-500">= {formatCredits(credits)} credits</span>
          )}
        </span>
      </Field>

      {coupon ? (
        <div role="status" className="flex items-center gap-[12px] rounded-[var(--radius-control)] bg-success-tint px-[14px] py-[10px] text-sm">
          <TicketPercent size={16} className="shrink-0 text-success" aria-hidden />
          <span className="flex-1 text-grey-950">
            <span className="figures font-medium">{showCode(coupon.code)}</span> applied · {formatCredits(coupon.credits)} bonus credits
          </span>
          <button
            type="button"
            onClick={() => {
              setCoupon(null)
              setCode(emptyCode())
            }}
            className="cursor-pointer text-sm font-medium text-grey-900 underline underline-offset-2 hover:text-grey-600"
          >
            Remove
          </button>
        </div>
      ) : couponOpen ? (
        <div className="flex flex-col gap-[8px]">
          <div className="flex items-baseline justify-between gap-[12px]">
            <span className="text-sm font-medium text-grey-950">Coupon code</span>
            <button
              type="button"
              onClick={() => {
                setCouponOpen(false)
                setCode(emptyCode())
                setCouponError('')
              }}
              className="cursor-pointer text-xs text-grey-600 hover:text-grey-950"
            >
              Cancel
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-[10px]">
            <CouponInput
              value={code}
              invalid={!!couponError}
              onChange={(v) => {
                setCode(v)
                setCouponError('')
              }}
              onSubmit={redeem}
            />
            <button type="button" onClick={redeem} disabled={!code.some(Boolean)} className={`${buttonOutline} disabled:cursor-not-allowed disabled:text-grey-400`}>
              Redeem
            </button>
          </div>
          {couponError ? (
            <p role="alert" className="text-xs/[var(--leading-snug)] text-alert">
              {couponError}
            </p>
          ) : (
            <p className="text-xs/[var(--leading-snug)] text-grey-500">The 8 characters on your coupon. Paste it to fill every box.</p>
          )}
        </div>
      ) : (
        <button type="button" onClick={() => setCouponOpen(true)} className="flex w-fit cursor-pointer items-center gap-[8px] text-sm font-medium text-grey-900 hover:text-grey-600">
          <TicketPercent size={16} aria-hidden /> Have a coupon?
        </button>
      )}

      {summary}
      {!needsDetails && payWith}
      {!needsDetails && (
        <p className="text-xs/[var(--leading-snug)] text-grey-500">
          Invoice to {details.company}, {details.email}
        </p>
      )}
    </Dialog>
  )
}

const UNTIL = ['End of today', '7 days · Nov 5', 'End of month · Nov 30', 'No end date']

/**
 * Admin · Give credits. Pick people (those at a limit come first, already
 * ticked when the admin arrives from their row), an amount each, and an end
 * date. The total is checked against the pool before anything moves.
 */
export function GiveCreditsDialog({
  people,
  pool,
  preselect = [],
  onGive,
  onBuyMore,
  onClose,
}: {
  people: OrgMember[]
  pool: number
  preselect?: string[]
  onGive: (ids: string[], amount: number, until: string) => void
  onBuyMore: () => void
  onClose: () => void
}) {
  const [selected, setSelected] = useState<string[]>(preselect)
  const [amount, setAmount] = useState(100)
  const [until, setUntil] = useState(UNTIL[1])
  const atLimit = (p: OrgMember) => p.today >= PLANS[p.plan].dailyCredits || p.month >= PLANS[p.plan].monthlyCredits * 0.9
  const list = people.filter((p) => p.active).sort((a, b) => Number(atLimit(b)) - Number(atLimit(a)))
  const total = amount * selected.length
  const short = total > pool

  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))

  return (
    <Dialog
      title="Give credits"
      subtitle={`From the pool · ${formatCredits(pool)} available`}
      width={600}
      onClose={onClose}
      footer={
        <>
          <span className={`figures mr-auto text-sm ${short ? 'text-caution' : 'text-grey-600'}`}>
            {selected.length === 0 ? (
              'Choose who gets credits'
            ) : short ? (
              <>
                Needs {formatCredits(total)}, pool has {formatCredits(pool)}.{' '}
                <button type="button" onClick={onBuyMore} className="cursor-pointer font-medium text-grey-950 underline underline-offset-2">
                  Buy credits
                </button>
              </>
            ) : (
              <>
                {formatCredits(total)} credits · pool after <span className="font-medium text-grey-950">{formatCredits(pool - total)}</span>
              </>
            )}
          </span>
          <button type="button" onClick={onClose} className={buttonQuiet}>
            Cancel
          </button>
          <button type="button" disabled={!selected.length || short} onClick={() => onGive(selected, amount, until)} className={buttonPrimary}>
            {selected.length ? `Give to ${selected.length} ${selected.length === 1 ? 'person' : 'people'}` : 'Give credits'}
          </button>
        </>
      }
    >
      <fieldset className="flex flex-col gap-[8px]">
        <legend className="pb-[8px] text-sm font-medium text-grey-950">Who gets them</legend>
        <ul className="max-h-[220px] divide-y divide-rule overflow-y-auto rounded-[var(--radius-card)] border border-solid border-rule">
          {list.map((p) => {
            const on = selected.includes(p.id)
            return (
              <li key={p.id}>
                <label className="flex cursor-pointer items-center gap-[12px] px-[14px] py-[9px] hover:bg-grey-50">
                  <input type="checkbox" checked={on} onChange={() => toggle(p.id)} className="accent-grey-900" />
                  <span aria-hidden className="flex size-[28px] items-center justify-center rounded-[var(--radius-xs)] border border-solid border-grey-100 bg-grey-50 text-xs font-medium text-grey-950">
                    {initials(p.name)}
                  </span>
                  <span className="flex-1 text-sm text-grey-950">{p.name}</span>
                  <span className="text-xs text-grey-500">{PLANS[p.plan].name}</span>
                  {atLimit(p) && <span className="w-[96px] text-right text-xs font-medium text-alert">Near or at limit</span>}
                  {!atLimit(p) && <span className="w-[96px]" />}
                </label>
              </li>
            )
          })}
        </ul>
      </fieldset>

      <div className="grid grid-cols-2 gap-[16px]">
        <fieldset className="flex flex-col gap-[8px]">
          <legend className="pb-[8px] text-sm font-medium text-grey-950">Credits each</legend>
          <div className="flex gap-[6px]">
            {[50, 100, 200, 500].map((a) => (
              <button
                key={a}
                type="button"
                aria-pressed={amount === a}
                onClick={() => setAmount(a)}
                className={`figures h-[34px] flex-1 cursor-pointer rounded-[var(--radius-pill)] border border-solid text-sm ${amount === a ? 'border-grey-900 bg-grey-900 text-white' : 'border-rule text-grey-600 hover:border-grey-200'}`}
              >
                {a}
              </button>
            ))}
          </div>
        </fieldset>
        <label className="flex flex-col gap-[8px]">
          <span className="text-sm font-medium text-grey-950">Available until</span>
          <select value={until} onChange={(e) => setUntil(e.target.value)} className="h-[34px] cursor-pointer rounded-[var(--radius-field)] border border-solid border-rule bg-surface px-[10px] text-sm text-grey-900">
            {UNTIL.map((u) => (
              <option key={u}>{u}</option>
            ))}
          </select>
        </label>
      </div>
      <p className="text-xs text-grey-500">Unused credits come back to the pool when they end. They're used only after a person's own limit is reached.</p>
    </Dialog>
  )
}

/** Admin · Buy packages. Add seats of each package; the bill change is shown before paying. */
export function BuyPackagesDialog({
  seats,
  onBuy,
  onClose,
}: {
  seats: Record<PlanId, number>
  onBuy: (add: Record<PlanId, number>) => void
  onClose: () => void
}) {
  const [add, setAdd] = useState<Record<PlanId, number>>({ starter: 2, business: 0, pro: 0 })
  const ids = Object.keys(PLANS) as PlanId[]
  const extra = ids.reduce((sum, id) => sum + PLANS[id].price * add[id], 0)
  const count = ids.reduce((sum, id) => sum + add[id], 0)
  const next = monthlyBill(Object.fromEntries(ids.map((id) => [id, seats[id] + add[id]])) as Record<PlanId, number>)

  return (
    <Dialog
      title="Buy packages"
      subtitle="Each package is for one person. Assign them in People."
      width={600}
      onClose={onClose}
      footer={
        <>
          <span className="figures mr-auto text-sm whitespace-nowrap text-grey-600">
            {count ? (
              <>
                +CHF {extra} a month · new total <span className="font-medium text-grey-950">CHF {formatCredits(next)}</span>
              </>
            ) : (
              'Add at least one package'
            )}
          </span>
          <button type="button" onClick={onClose} className={buttonQuiet}>
            Cancel
          </button>
          <button type="button" disabled={!count} onClick={() => onBuy(add)} className={buttonPrimary}>
            Buy {count || ''} {count === 1 ? 'package' : 'packages'}
          </button>
        </>
      }
    >
      <ul className="divide-y divide-rule rounded-[var(--radius-card)] border border-solid border-rule">
        {ids.map((id) => (
          <li key={id} className="flex items-center gap-[16px] px-[16px] py-[12px]">
            <div className="flex flex-1 flex-col">
              <span className="text-sm font-medium text-grey-950">{PLANS[id].name}</span>
              <span className="figures text-xs text-grey-500">
                CHF {PLANS[id].price} / month · you have {seats[id]}
              </span>
            </div>
            <div className="flex items-center gap-[4px] rounded-[var(--radius-pill)] border border-solid border-rule p-[3px]">
              <button type="button" aria-label={`One fewer ${PLANS[id].name}`} disabled={!add[id]} onClick={() => setAdd({ ...add, [id]: add[id] - 1 })} className="flex size-[28px] cursor-pointer items-center justify-center rounded-[var(--radius-pill)] text-grey-900 hover:bg-grey-100 disabled:cursor-not-allowed disabled:text-grey-200">
                <Minus size={14} aria-hidden />
              </button>
              <span className="figures w-[28px] text-center text-sm font-medium text-grey-950">{add[id]}</span>
              <button type="button" aria-label={`One more ${PLANS[id].name}`} onClick={() => setAdd({ ...add, [id]: add[id] + 1 })} className="flex size-[28px] cursor-pointer items-center justify-center rounded-[var(--radius-pill)] text-grey-900 hover:bg-grey-100">
                <Plus size={14} aria-hidden />
              </button>
            </div>
          </li>
        ))}
      </ul>
      <p className="text-xs text-grey-500">Charged from {orgInfo.nextCharge}; this month is prorated. Card: {orgInfo.card}.</p>
    </Dialog>
  )
}
