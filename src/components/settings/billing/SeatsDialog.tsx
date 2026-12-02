import { useState } from 'react'
import { ChevronDown, CreditCard, Info, Lock, Minus, Plus } from 'lucide-react'
import { Dialog, buttonOutline, buttonPrimary, buttonQuiet } from '../Dialog'
import { BillingToggle } from '../teams/OtherTabs'
import { BillingFields, Field, Steps, fieldClass, hasBillingDetails, useBillingForm } from './BillingForm'
import { accountInfo } from '../../../lib/account'
import { NEXT_BILL_DATE, PLAN_IDS, TEAM_PLANS, chf, num, seatPrice, unitOf, type Billing, type PlanId } from '../../../lib/team'
import type { TeamState } from '../../../lib/useTeamState'

const MAX_SEATS = 999

const stepButton =
  'flex size-[42px] shrink-0 cursor-pointer items-center justify-center text-grey-900 hover:bg-grey-50 disabled:cursor-not-allowed disabled:text-grey-200 disabled:hover:bg-transparent'

/**
 * Buy or manage seats, one plan at a time. Opened from a plan, that plan is set;
 * opened from anywhere else, the admin picks the plan first. A plan not bought yet
 * chooses monthly or yearly here. Adding seats is paid now; removing only drops
 * seats nobody holds, on the next bill date. With no billing details saved, a
 * second step asks for them before paying.
 */
export function SeatsDialog({
  team,
  plan: given,
  lock = false,
  need = 0,
  forWhom,
  onDone,
  onClose,
}: {
  team: TeamState
  /** The plan to open on. */
  plan?: PlanId
  /** Hide the plan picker, when the seat is for a plan already chosen elsewhere. */
  lock?: boolean
  /** Seats that must be added, for someone waiting on this plan. */
  need?: number
  /** Who the seat is for, when it is bought to give someone a plan. */
  forWhom?: string
  onDone: (plan: PlanId, message: string) => void
  onClose: () => void
}) {
  const { seats, free, periods, card, cardExpiry, details, cancelled } = team
  const [plan, setPlan] = useState<PlanId | ''>(given ?? '')
  const bought = plan ? seats[plan] : 0
  const inUse = plan ? bought - free[plan] : 0
  /* Never below the seats people hold, and never to zero: stopping a plan is Cancel plan. */
  const min = !plan ? 0 : need ? bought + need : Math.max(inUse, 1)
  const [count, setCount] = useState(() => (given ? Math.max(seats[given] ? seats[given] + need : Math.max(1, need), 1) : 1))
  const [period, setPeriod] = useState<Billing>(given ? periods[given] : 'monthly')
  const [step, setStep] = useState<1 | 2>(1)
  const [tried, setTried] = useState(false)
  const billing = useBillingForm(details, accountInfo.name)

  const name = plan ? TEAM_PLANS[plan].name : ''
  const billed = plan && bought ? periods[plan] : period
  const price = plan ? seatPrice(plan, billed) : 0
  const unit = unitOf(billed)
  const added = Math.max(0, count - bought)
  const removed = Math.max(0, bought - count)
  const due = added * price
  const needsDetails = added > 0 && !hasBillingDetails(details)
  const ending = plan && bought > 0 && cancelled[plan]

  function pick(next: PlanId | '') {
    setPlan(next)
    setTried(false)
    if (!next) return
    setPeriod(periods[next])
    setCount(seats[next] ? seats[next] + need : Math.max(1, need))
  }

  function save(saved?: ReturnType<typeof billing.submit>) {
    if (!plan) return
    team.setSeats((s) => ({ ...s, [plan]: count }))
    if (!bought) team.setPeriods((p) => ({ ...p, [plan]: period }))
    if (saved) team.setDetails(saved)
    if (added && cancelled[plan]) team.setCancelled((c) => ({ ...c, [plan]: false }))
    onDone(
      plan,
      added
        ? `${num(added)} ${name} ${added === 1 ? 'seat' : 'seats'} added`
        : `${num(removed)} ${name} ${removed === 1 ? 'seat' : 'seats'} will be removed on ${NEXT_BILL_DATE}`,
    )
  }

  function primary() {
    setTried(true)
    if (!plan || count === bought) return
    if (needsDetails) return setStep(2)
    save()
  }

  const action = !plan
    ? 'Choose a plan'
    : removed
      ? `Remove ${num(removed)} ${removed === 1 ? 'seat' : 'seats'}`
      : added === 0
        ? 'No change'
        : needsDetails
          ? 'Continue'
          : card
            ? `Pay ${chf(due)}`
            : 'Continue to checkout'

  const summary = plan && (
    <dl className="figures flex flex-col rounded-[var(--radius-card)] border border-solid border-rule text-sm/[var(--leading-snug)]">
      <div className="flex flex-col gap-[8px] px-[16px] py-[14px]">
        {added > 0 && (
          <div className="flex justify-between gap-[16px]">
            <dt className="text-grey-600">
              {bought ? '+' : ''}
              {num(added)} {added === 1 ? 'seat' : 'seats'} × {chf(price)} / {unit}
            </dt>
            <dd className="text-grey-950">{chf(due)}</dd>
          </div>
        )}
        {removed > 0 && (
          <div className="flex justify-between gap-[16px]">
            <dt className="text-grey-600">
              −{num(removed)} {removed === 1 ? 'seat' : 'seats'}, removed on {NEXT_BILL_DATE}
            </dt>
            <dd className="text-grey-950">−{chf(removed * price)}</dd>
          </div>
        )}
        {count === bought && <p className="text-grey-600">No change to your seats yet.</p>}
        <div className="flex justify-between gap-[16px]">
          <dt className="text-grey-600">
            {name} from {NEXT_BILL_DATE}
          </dt>
          <dd className="text-grey-950">
            {num(count)} {count === 1 ? 'seat' : 'seats'} · {chf(count * price)} / {unit}
          </dd>
        </div>
      </div>
      <div className="flex justify-between gap-[16px] border-t border-solid border-rule px-[16px] py-[12px]">
        <dt className="font-medium text-grey-950">Due now</dt>
        <dd className="font-medium text-grey-950">{chf(due)}</dd>
      </div>
    </dl>
  )

  const payWith =
    added > 0 &&
    (card ? (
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
    ))

  if (step === 2 && plan) {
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
            <button
              type="button"
              onClick={() => {
                const saved = billing.submit()
                if (saved) save(saved)
              }}
              className={buttonPrimary}
            >
              {card ? `Pay ${chf(due)}` : 'Continue to checkout'}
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

  const title = !plan || !given ? 'Buy or manage seats' : bought ? `Manage ${name} seats` : `Buy ${name} seats`

  return (
    <Dialog
      eyebrow={needsDetails ? 'Step 1 of 2' : undefined}
      title={title}
      subtitle={
        forWhom
          ? `No ${name} seat is free for ${forWhom}. ${forWhom === 'you' ? 'You get' : 'They get'} the plan as soon as you buy.`
          : 'One plan at a time. Each seat is for one person.'
      }
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={buttonQuiet}>
            Cancel
          </button>
          <button type="button" onClick={primary} disabled={!!plan && count === bought} className={buttonPrimary}>
            {action}
          </button>
        </>
      }
    >
      {needsDetails && <Steps at={1} />}

      {!lock && (
        <Field label="Plan" error={tried && !plan ? 'Choose the plan to buy or manage seats for' : ''}>
          <span className="relative flex">
            <select value={plan} onChange={(e) => pick(e.target.value as PlanId | '')} className={`${fieldClass} cursor-pointer appearance-none pr-[40px] ${tried && !plan ? 'border-alert' : 'border-rule'} ${plan ? '' : 'text-grey-500'}`}>
              <option value="" disabled>
                Choose a plan
              </option>
              {PLAN_IDS.map((id) => (
                <option key={id} value={id}>
                  {TEAM_PLANS[id].name} · {seats[id] ? `${num(seats[id] - free[id])} of ${num(seats[id])} seats in use` : 'Not bought yet'}
                </option>
              ))}
            </select>
            <ChevronDown size={16} className="pointer-events-none absolute top-1/2 right-[14px] -translate-y-1/2 text-grey-500" aria-hidden />
          </span>
        </Field>
      )}

      {plan && (
        <>
          <div className="flex flex-wrap items-end justify-between gap-x-[24px] gap-y-[16px]">
            <div className="flex flex-col gap-[8px]">
              <span className="text-sm font-medium text-grey-950">Billing</span>
              {bought ? (
                <span className="figures flex h-[42px] items-center text-sm text-grey-600">
                  {chf(price)} per seat, billed {billed}
                </span>
              ) : (
                <div className="flex h-[42px] items-center gap-[12px]">
                  <BillingToggle label={`Billing period for ${name}`} value={period} onChange={setPeriod} />
                  <span className="figures text-sm text-grey-600">
                    {chf(price)} / {unit}
                  </span>
                </div>
              )}
            </div>

            <div className="flex flex-col gap-[8px]">
              <span id="seat-count" className="text-sm font-medium text-grey-950">
                {bought ? 'Seats in total' : 'Seats'}
              </span>
              <div role="group" aria-labelledby="seat-count" className="flex w-fit items-center overflow-hidden rounded-[var(--radius-field)] border border-solid border-rule">
                <button type="button" aria-label="One seat fewer" disabled={count <= min} onClick={() => setCount((c) => Math.max(min, c - 1))} className={stepButton}>
                  <Minus size={16} aria-hidden />
                </button>
                <input
                  value={count}
                  inputMode="numeric"
                  aria-label={`${name} seats`}
                  onChange={(e) => setCount(Math.min(MAX_SEATS, Number(e.target.value.replace(/\D/g, '')) || 0))}
                  onBlur={() => setCount((c) => Math.max(min, c))}
                  className="figures h-[42px] w-[56px] border-x border-solid border-rule text-center text-sm font-medium text-grey-950 outline-none focus:bg-grey-50"
                />
                <button type="button" aria-label="One seat more" disabled={count >= MAX_SEATS} onClick={() => setCount((c) => Math.min(MAX_SEATS, c + 1))} className={stepButton}>
                  <Plus size={16} aria-hidden />
                </button>
              </div>
            </div>
          </div>

          {bought > 0 && (
            <p className="figures -mt-[6px] text-xs/[var(--leading-snug)] text-grey-500">
              You have {num(bought)}, {num(inUse)} in use.{' '}
              {inUse > 0 ? `You can't go below ${num(inUse)}: free a seat in Teams first.` : 'Removing seats takes effect on the next bill date.'}
            </p>
          )}

          {ending && added > 0 && (
            <p className="flex items-start gap-[8px] rounded-[var(--radius-control)] bg-grey-100 px-[14px] py-[10px] text-sm/[var(--leading-snug)] text-grey-800">
              <Info size={16} aria-hidden className="mt-[1px] shrink-0" /> {name} is set to end on {NEXT_BILL_DATE}. Adding seats keeps it.
            </p>
          )}

          {summary}
          {!needsDetails && payWith}
        </>
      )}
    </Dialog>
  )
}
