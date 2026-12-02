import { useState } from 'react'
import { Dialog, buttonDanger, buttonQuiet } from '../Dialog'
import { DetailsDialog } from '../billing/BillingDialogs'
import { SeatsDialog } from '../billing/SeatsDialog'
import { hasBillingDetails } from '../billing/BillingForm'
import { usePeriods } from '../scope'
import { Card, Row, StatusTag, outlineButton } from './parts'
import { ME_ID, NEXT_BILL_DATE, PLAN_IDS, TEAM_PLANS, chf, num, seatPrice, unitOf, type PlanId } from '../../../lib/team'
import type { TeamState } from '../../../lib/useTeamState'

const dangerOutline =
  'flex h-[38px] shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-pill)] border border-solid border-alert/40 bg-surface px-[16px] text-sm font-medium whitespace-nowrap text-alert hover:bg-alert-tint'

const SHOWN = 5

function Tag({ tone, children }: { tone: 'quiet' | 'alert'; children: string }) {
  return (
    <span className={`figures inline-flex shrink-0 items-center rounded-[var(--radius-pill)] px-[10px] py-[2px] text-xs font-medium ${tone === 'alert' ? 'bg-alert-tint text-alert' : 'border border-solid border-rule text-grey-600'}`}>
      {children}
    </span>
  )
}

/**
 * Cancelling a plan. Says what changes and when before anything happens: seats
 * run to the end of the period, then the people on it lose the plan's credits.
 */
function CancelPlanDialog({ id, team, onConfirm, onClose }: { id: PlanId; team: TeamState; onConfirm: () => void; onClose: () => void }) {
  const periods = usePeriods()
  const plan = TEAM_PLANS[id]
  const seats = team.seats[id]
  const on = team.people.filter((p) => p.plan === id)
  const invited = team.invites.filter((i) => i.plan === id).length
  const saving = seatPrice(id, periods[id]) * seats
  const names = [...on].sort((a, b) => Number(b.id === ME_ID) - Number(a.id === ME_ID))

  return (
    <Dialog
      title={`Cancel ${plan.name}?`}
      subtitle={`Your ${num(seats)} ${plan.name} ${seats === 1 ? 'seat stays' : 'seats stay'} active until ${NEXT_BILL_DATE}. Nothing changes before then.`}
      width={520}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={buttonQuiet}>
            Keep plan
          </button>
          <button type="button" onClick={onConfirm} className={buttonDanger}>
            Cancel plan
          </button>
        </>
      }
    >
      <section aria-labelledby="cancel-changes" className="flex flex-col rounded-[var(--radius-card)] border border-solid border-rule">
        <h3 id="cancel-changes" className="border-b border-solid border-rule px-[16px] py-[12px] text-sm font-medium text-grey-950">
          On {NEXT_BILL_DATE}
        </h3>
        <dl className="flex flex-col divide-y divide-rule text-sm/[var(--leading-snug)]">
          <div className="flex flex-col gap-[10px] px-[16px] py-[14px]">
            <dt className="text-grey-950">
              {on.length ? `${num(on.length)} ${on.length === 1 ? 'person loses' : 'people lose'} their ${plan.name} plan` : `No one is on ${plan.name} right now`}
            </dt>
            {on.length > 0 && (
              <dd className="flex flex-col gap-[10px]">
                <span className="text-grey-600">
                  They keep their account, without {num(plan.dailyCredits)} credits a day. Anyone with access to shared credits can still use those.
                </span>
                <ul className="flex flex-wrap gap-[6px]">
                  {names.slice(0, SHOWN).map((p) => (
                    <li key={p.id} className="rounded-[var(--radius-pill)] bg-grey-100 px-[10px] py-[3px] text-xs text-grey-900">
                      {p.id === ME_ID ? 'You' : p.name}
                    </li>
                  ))}
                  {names.length > SHOWN && <li className="flex items-center px-[6px] text-xs text-grey-600">and {names.length - SHOWN} more</li>}
                </ul>
              </dd>
            )}
          </div>
          {invited > 0 && (
            <div className="px-[16px] py-[14px]">
              <dt className="text-grey-950">
                {num(invited)} pending {invited === 1 ? 'invite joins' : 'invites join'} without a plan
              </dt>
            </div>
          )}
          <div className="flex flex-wrap items-baseline justify-between gap-x-[16px] px-[16px] py-[14px]">
            <dt className="text-grey-950">Your bill goes down by</dt>
            <dd className="figures font-medium text-grey-950">
              {chf(saving)} / {unitOf(periods[id])}
            </dd>
          </div>
        </dl>
      </section>
      <p className="text-sm/[var(--leading-snug)] text-grey-600">You can keep the plan any time before {NEXT_BILL_DATE}.</p>
    </Dialog>
  )
}

/**
 * Admin · Account · Subscription. The admin's own plan, then every plan the
 * organisation pays for, one row each with its seats and cost, so any one can be
 * stopped without touching the others. Billing details sit underneath, the same
 * ones as Plans & Billing.
 */
export function SubscriptionTab({ team, onToast, onGoToBilling }: { team: TeamState; onToast: (t: string) => void; onGoToBilling: () => void }) {
  const periods = usePeriods()
  const { seats, free, cancelled, setCancelled, people, details } = team
  const [open, setOpen] = useState<{ kind: 'cancel'; id: PlanId } | { kind: 'seats'; plan?: PlanId } | { kind: 'details' } | null>(null)

  const me = people.find((p) => p.id === ME_ID)
  const mine = me?.plan ? TEAM_PLANS[me.plan] : null
  const myEnds = me?.plan && cancelled[me.plan]

  return (
    <div className="flex flex-col gap-[16px]">
      <Card title="Your plan">
        <Row
          label={mine ? mine.name : 'No plan yet'}
          hint={
            mine
              ? `${myEnds ? `Ends on ${NEXT_BILL_DATE}` : `Renews on ${NEXT_BILL_DATE}`} · ${num(mine.dailyCredits)} credits a day · ${num(mine.monthlyCredits)} a month`
              : 'Give yourself a seat from Teams, like anyone else.'
          }
        >
          <div className="flex @2xl:justify-end">{mine && (myEnds ? <Tag tone="alert">Cancelled</Tag> : <StatusTag on>Active</StatusTag>)}</div>
        </Row>
      </Card>

      <Card
        title="Plans in your organization"
        sub={`Seats renew on ${NEXT_BILL_DATE}. Cancelling stops a plan on that date, not today.`}
        right={
          <button type="button" onClick={() => setOpen({ kind: 'seats' })} className={outlineButton}>
            Manage seats
          </button>
        }
      >
        {PLAN_IDS.map((id) => {
          const plan = TEAM_PLANS[id]
          const bought = seats[id]
          const used = bought - free[id]
          const price = seatPrice(id, periods[id])
          const unit = unitOf(periods[id])
          const ending = bought > 0 && cancelled[id]
          const onPlan = people.filter((p) => p.plan === id).length
          return (
            <Row
              key={id}
              label={plan.name}
              hint={
                !bought
                  ? `No seats · ${chf(price)} per seat / ${unit}`
                  : ending
                    ? `Ends on ${NEXT_BILL_DATE}. ${onPlan ? `${num(onPlan)} ${onPlan === 1 ? 'person moves' : 'people move'} to no plan then.` : ''}`
                    : `${num(used)} of ${num(bought)} ${bought === 1 ? 'seat' : 'seats'} in use · ${chf(price)} per seat / ${unit}`
              }
            >
              <div className="flex flex-wrap items-center gap-x-[16px] gap-y-[8px] @2xl:grid @2xl:grid-cols-[minmax(0,1fr)_auto_128px] @2xl:justify-items-end">
                <span className="flex">{bought > 0 && (ending ? <Tag tone="alert">Cancelled</Tag> : <Tag tone="quiet">{free[id] ? `${num(free[id])} free` : 'Full'}</Tag>)}</span>
                <span className={`figures min-w-[120px] text-right text-sm whitespace-nowrap ${ending ? 'text-grey-500 line-through' : 'text-grey-950'}`}>
                  {bought > 0 ? `${chf(price * bought)} / ${unit}` : ''}
                </span>
                {!bought ? (
                  <button type="button" onClick={() => setOpen({ kind: 'seats', plan: id })} className={`${outlineButton} @2xl:w-full`}>
                    Buy seats
                  </button>
                ) : ending ? (
                  <button
                    type="button"
                    onClick={() => {
                      setCancelled((c) => ({ ...c, [id]: false }))
                      onToast(`${plan.name} will renew on ${NEXT_BILL_DATE}`)
                    }}
                    className={`${outlineButton} @2xl:w-full`}
                  >
                    Keep plan
                  </button>
                ) : (
                  <button type="button" onClick={() => setOpen({ kind: 'cancel', id })} className={`${dangerOutline} @2xl:w-full`}>
                    Cancel plan
                  </button>
                )}
              </div>
            </Row>
          )
        })}
      </Card>

      <Card
        title="Billing details"
        sub="On every invoice. The same details as Plans & Billing."
        right={
          <button type="button" onClick={() => setOpen({ kind: 'details' })} className={outlineButton}>
            {hasBillingDetails(details) ? 'Edit' : 'Add details'}
          </button>
        }
      >
        {!hasBillingDetails(details) ? (
          <p className="pt-[8px] pb-[12px] text-sm/[var(--leading-snug)] text-grey-600">
            None yet. Your company name, address and invoice email go on every invoice. You'll be asked for them the first time you pay.
          </p>
        ) : (
        <dl className="flex flex-col gap-[10px] pt-[8px] pb-[12px] text-sm/[var(--leading-snug)]">
          {(
            [
              ['Company', details.company],
              ['Address', details.address],
              ['VAT number', details.vat],
              ['Invoices go to', details.email],
            ] as const
          ).map(([k, v]) => (
            <div key={k} className="grid grid-cols-[112px_minmax(0,1fr)] gap-[12px]">
              <dt className="text-grey-600">{k}</dt>
              <dd className={`break-words ${v ? 'text-grey-950' : 'text-grey-500'}`}>{v || 'Not added'}</dd>
            </div>
          ))}
        </dl>
        )}
        <p className="border-t border-solid border-rule py-[12px] text-sm text-grey-600">
          Payment method and invoices are in{' '}
          <button type="button" onClick={onGoToBilling} className="cursor-pointer font-medium text-grey-950 underline underline-offset-2 hover:text-grey-600">
            Plans & Billing
          </button>
          .
        </p>
      </Card>

      {open?.kind === 'cancel' && (
        <CancelPlanDialog
          id={open.id}
          team={team}
          onClose={() => setOpen(null)}
          onConfirm={() => {
            setCancelled((c) => ({ ...c, [open.id]: true }))
            onToast(`${TEAM_PLANS[open.id].name} cancelled. It ends on ${NEXT_BILL_DATE}.`)
            setOpen(null)
          }}
        />
      )}
      {open?.kind === 'seats' && (
        <SeatsDialog
          team={team}
          plan={open.plan}
          onClose={() => setOpen(null)}
          onDone={(_, message) => {
            onToast(message)
            setOpen(null)
          }}
        />
      )}
      {open?.kind === 'details' && (
        <DetailsDialog
          details={details}
          onClose={() => setOpen(null)}
          onSave={(next) => {
            team.setDetails(next)
            onToast('Billing details updated')
            setOpen(null)
          }}
        />
      )}
    </div>
  )
}
