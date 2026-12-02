import { useState, type ReactNode } from 'react'
import { AlertCircle, CheckCircle2, Clock, Info, X } from 'lucide-react'
import { Meter } from '../../admin/Meter'
import { WorkspaceSwitcher } from '../scope'
import { BreakdownTable } from '../usage/BreakdownTable'
import { DailyChart } from '../usage/DailyChart'
import { Activity, Card, PeriodControls, RankedBars, Segmented, TokenUsage } from '../usage/AdminUsage'
import { DAILY_RENEWS, MONTHLY_RENEWS, PREVIEWS, isBlocked, limitState, personalUsage as data, type LimitState, type PreviewKey } from '../../../lib/personalUsage'
import { PlanPicker } from '../teams/PlanPicker'
import { SeatsDialog } from '../billing/SeatsDialog'
import { ME_ID, PLAN_IDS, TEAM_PLANS, num, type PlanId, type UpdateRequest } from '../../../lib/team'
import type { TeamState } from '../../../lib/useTeamState'

const outline = 'flex h-[38px] shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-pill)] border border-solid border-grey-900 bg-surface px-[16px] text-sm font-medium whitespace-nowrap text-grey-950 hover:bg-grey-100'
const quiet = 'flex h-[38px] shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-pill)] px-[12px] text-sm font-medium whitespace-nowrap text-grey-900 hover:bg-grey-950/5'

const TONES = {
  alert: { box: 'bg-alert-tint', ink: 'text-alert', Icon: AlertCircle },
  caution: { box: 'bg-caution-tint', ink: 'text-caution', Icon: AlertCircle },
  success: { box: 'bg-success-tint', ink: 'text-success', Icon: CheckCircle2 },
  neutral: { box: 'bg-grey-100', ink: 'text-grey-800', Icon: Clock },
}

/** The one thing this person should know right now, and what they can do about it. */
export function Notice({ tone, title, body, children, onDismiss }: { tone: keyof typeof TONES; title: string; body: ReactNode; children?: ReactNode; onDismiss?: () => void }) {
  const { box, ink, Icon } = TONES[tone]
  return (
    <div role="status" className={`flex flex-wrap items-center gap-x-[16px] gap-y-[10px] rounded-[var(--radius-card)] px-[16px] py-[14px] ${box}`}>
      <div className="flex min-w-0 flex-1 basis-[280px] items-start gap-[12px]">
        <Icon size={18} strokeWidth={1.8} className={`mt-[1px] shrink-0 ${ink}`} aria-hidden />
        <div className="flex min-w-0 flex-col gap-[2px]">
          <p className={`text-sm/[var(--leading-snug)] font-medium ${ink}`}>{title}</p>
          <div className="text-sm/[var(--leading-snug)] text-grey-800">{body}</div>
        </div>
      </div>
      {children && <div className="flex flex-wrap items-center gap-[4px]">{children}</div>}
      {onDismiss && (
        <button type="button" aria-label="Dismiss" onClick={onDismiss} className="flex size-[32px] shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-pill)] text-grey-600 hover:bg-grey-950/5">
          <X size={16} aria-hidden />
        </button>
      )}
    </div>
  )
}

export function CreditCard({ title, left, used, max, state, foot, tag, note }: { title: string; left: number; used?: number; max?: number; state: 'ok' | 'near' | 'limit'; foot: string; tag?: string; note?: string }) {
  return (
    <section aria-label={title} className="flex min-w-0 flex-col gap-[10px] rounded-[var(--radius-card)] border border-solid border-rule bg-surface p-[16px] md:p-[20px]">
      <header className="flex flex-wrap items-center justify-between gap-[8px]">
        <h2 className="text-sm/[var(--leading-relaxed)] font-medium text-grey-950">{title}</h2>
        {tag && <span className="rounded-[var(--radius-pill)] bg-grey-100 px-[8px] text-xs/[20px] font-medium text-grey-800">{tag}</span>}
      </header>
      <p className={`figures text-[length:var(--text-stat)]/[var(--leading-tight)] font-medium ${state === 'limit' ? 'text-alert' : 'text-grey-950'}`}>
        {num(left)} <span className="text-sm font-normal text-grey-500">credits left</span>
      </p>
      {used !== undefined && max !== undefined ? (
        <>
          <Meter value={used} max={Math.max(max, 1)} state={state} label={`${title}: ${used} of ${max} credits used`} />
          <p className="figures text-xs/[var(--leading-snug)] text-grey-500">{num(used)} of {num(max)} used</p>
        </>
      ) : (
        <p className="figures text-xs/[var(--leading-snug)] text-grey-500">{note}</p>
      )}
      <p className="mt-auto min-h-[44px] border-t border-solid border-rule pt-[10px] text-xs/[var(--leading-snug)] text-grey-600">{foot}</p>
    </section>
  )
}

const asked = (r: UpdateRequest) => (r.kind === 'upgrade' && r.target ? `${TEAM_PLANS[r.target].name} plan` : 'Access to shared credits')

function requestStatus(r: UpdateRequest) {
  if (r.status === 'open') return { label: 'Waiting', cls: 'bg-grey-100 text-grey-800' }
  if (r.outcome === 'Declined') return { label: 'Declined', cls: 'bg-grey-100 text-grey-600' }
  return { label: r.outcome ?? 'Done', cls: 'bg-success-tint text-success' }
}

type Tab = 'models' | 'agents'
const TABS: { id: Tab; label: string }[] = [
  { id: 'models', label: 'Models' },
  { id: 'agents', label: 'Agents' },
]

/**
 * Usage · one person. First what they can still do (plan, today, this month,
 * shared credits) and any answer from their admin; then the same sections the
 * admin sees, with only their own numbers. People never see prices.
 */
export function PersonalUsage({
  team,
  onReview,
  embedded = false,
}: {
  team: TeamState
  onReview: () => void
  /** Inside the admin's Usage page, which already has the title and the week. */
  embedded?: boolean
}) {
  const { people, setPeople, myCredits, requests, setRequests, closeRequests, pool, free } = team
  const [tab, setTab] = useState<Tab>('models')
  const [preview, setPreview] = useState<PreviewKey>('normal')

  const me = people.find((p) => p.id === ME_ID)!
  const plan = me.plan ? TEAM_PLANS[me.plan] : null
  const state: LimitState = limitState(me.plan, myCredits)
  const canUseCredits = me.creditAccess && pool > 0
  const blocked = isBlocked(state, canUseCredits)
  const mine = requests.filter((r) => r.personId === ME_ID)
  const pending = mine.find((r) => r.status === 'open')
  const fresh = mine.find((r) => r.status === 'handled' && !r.seen)
  const top = me.plan === PLAN_IDS[PLAN_IDS.length - 1]
  const dismiss = (id: string) => setRequests((list) => list.map((r) => (r.id === id ? { ...r, seen: true } : r)))
  const ask = () => team.setRequestOpen(true)

  /* An admin changes their own plan rather than asking for it, buying a seat first if none is free. */
  const [buying, setBuying] = useState<PlanId | null>(null)
  const applyMine = (next: PlanId) => {
    setPeople((list) => list.map((p) => (p.id === ME_ID ? { ...p, plan: next, active: true } : p)))
    closeRequests([ME_ID], `Moved to ${TEAM_PLANS[next].name}`)
  }
  const pick = (next: PlanId | null) => {
    if (!next) return
    if (free[next] > 0) applyMine(next)
    else setBuying(next)
  }

  const askButton = embedded ? (
    <PlanPicker
      value={me.plan}
      free={free}
      label="Change your plan"
      align="right"
      hideRemove
      onPick={pick}
      renderTrigger={({ open, toggle }) => (
        <button type="button" aria-expanded={open} onClick={toggle} className={outline}>{!plan ? 'Choose a plan' : top ? 'Change plan' : 'Upgrade'}</button>
      )}
    />
  ) : pending ? null : (
    <button type="button" onClick={ask} className={outline}>{!plan ? 'Request a plan' : blocked || state === 'near' ? (top ? 'Request credits' : 'Request more') : top ? 'Request credits' : 'Request upgrade'}</button>
  )

  let notice: ReactNode = null
  if (pending) {
    notice = (
      <Notice
        tone="neutral"
        title="Request sent to your admin"
        body={
          <>
            You asked for: {asked(pending)}. We'll tell you here when they answer.{' '}
            <button type="button" onClick={onReview} className="cursor-pointer font-medium underline underline-offset-2">You're an admin too: review it now</button>
          </>
        }
      >
        <button type="button" onClick={() => setRequests((list) => list.filter((r) => r.id !== pending.id))} className={quiet}>Cancel request</button>
      </Notice>
    )
  } else if (fresh?.outcome === 'Declined') {
    notice = (
      <Notice tone="neutral" title="Your admin declined your request" body={`You asked for: ${asked(fresh)}. You can ask again if things change.`} onDismiss={() => dismiss(fresh.id)}>
        <button type="button" onClick={ask} className={outline}>Ask again</button>
      </Notice>
    )
  } else if (fresh) {
    notice = (
      <Notice
        tone="success"
        title={fresh.outcome?.startsWith('Given') ? 'Your admin gave you access to shared credits' : `Your admin moved you to ${plan?.name ?? 'a new plan'}`}
        body={fresh.outcome?.startsWith('Given') ? `You can use them now, after your plan runs out. ${num(pool)} available.` : plan ? `You now have ${num(plan.dailyCredits)} credits a day and ${num(plan.monthlyCredits)} a month.` : ''}
        onDismiss={() => dismiss(fresh.id)}
      />
    )
  } else if (state === 'none') {
    notice = <Notice tone="caution" title="You don't have a plan yet" body={canUseCredits ? "You're using shared credits. Ask your admin for a plan to get daily and monthly credits." : 'Ask your admin for a plan to start using Buddy and your agents.'}>{askButton}</Notice>
  } else if ((state === 'daily' || state === 'monthly') && me.creditAccess && pool === 0) {
    notice = (
      <Notice tone="alert" title="Your plan and your team's shared credits have run out" body={state === 'daily' ? `Your plan renews ${DAILY_RENEWS}. Need to continue before then? Ask your admin.` : `Your plan renews on ${MONTHLY_RENEWS}. Need to continue before then? Ask your admin.`}>
        {askButton}
      </Notice>
    )
  } else if ((state === 'daily' || state === 'monthly') && !me.creditAccess) {
    notice = (
      <Notice tone="alert" title={state === 'daily' ? "You've used today's credits" : "You've used this month's credits"} body={state === 'daily' ? `They renew ${DAILY_RENEWS}. Need more before then? Ask your admin.` : `They renew on ${MONTHLY_RENEWS}. Need more before then? Ask your admin.`}>
        {askButton}
      </Notice>
    )
  } else if (state === 'daily' || state === 'monthly') {
    notice = <Notice tone="caution" title={state === 'daily' ? "You've used today's credits" : "You've used this month's credits"} body={`You're now using your team's shared credits. ${num(pool)} available.`}>{askButton}</Notice>
  } else if (state === 'near') {
    notice = <Notice tone="caution" title="You're close to a limit" body="Ask your admin for more before you run out, so your work isn't interrupted.">{askButton}</Notice>
  }

  const body = (
    <>
      {notice}

      <section aria-label="Your plan" className="flex flex-wrap items-center justify-between gap-[12px] rounded-[var(--radius-card)] border border-solid border-rule bg-surface p-[16px] md:px-[20px]">
        <div className="flex min-w-0 flex-col gap-[2px]">
          <p className="text-xs/[var(--leading-snug)] text-grey-500">Your plan</p>
          <p className="text-[length:var(--text-lg)]/[var(--leading-snug)] font-medium text-grey-950">{plan ? plan.name : 'No plan yet'}</p>
          <p className="figures text-sm/[var(--leading-snug)] text-grey-600">{plan ? `${num(plan.dailyCredits)} credits a day · ${num(plan.monthlyCredits)} a month` : 'Your admin chooses your plan'}</p>
        </div>
        {notice && !pending ? null : askButton}
      </section>

      <div className="@container">
        <div className={`grid auto-rows-fr grid-cols-1 gap-[16px] ${plan ? '@xl:grid-cols-3' : ''}`}>
          {plan && (
            <>
              <CreditCard
                title="Today"
                left={Math.max(plan.dailyCredits - myCredits.today, 0)}
                used={Math.min(myCredits.today, plan.dailyCredits)}
                max={plan.dailyCredits}
                state={myCredits.today >= plan.dailyCredits ? 'limit' : myCredits.today / plan.dailyCredits >= 0.8 ? 'near' : 'ok'}
                foot={`Renews ${DAILY_RENEWS}`}
              />
              <CreditCard
                title="This month"
                left={Math.max(plan.monthlyCredits - myCredits.month, 0)}
                used={Math.min(myCredits.month, plan.monthlyCredits)}
                max={plan.monthlyCredits}
                state={myCredits.month >= plan.monthlyCredits ? 'limit' : myCredits.month / plan.monthlyCredits >= 0.8 ? 'near' : 'ok'}
                foot={`Renews on ${MONTHLY_RENEWS}`}
              />
            </>
          )}
          <CreditCard
            title="Shared credits"
            left={me.creditAccess ? pool : 0}
            state={me.creditAccess && pool === 0 ? 'limit' : 'ok'}
            tag={!me.creditAccess ? 'No access' : canUseCredits && (state === 'daily' || state === 'monthly') ? 'In use' : undefined}
            note={me.creditAccess ? `You've used ${num(me.creditsUsed)}` : 'You can ask your admin for access'}
            foot={me.creditAccess ? 'Shared with your team. Used after your plan runs out. Never expire.' : 'Your admin chooses who can use these.'}
          />
        </div>
      </div>

      {mine.length > 0 && (
        <section aria-labelledby="my-requests-h" className="flex flex-col gap-[12px]">
          <h2 id="my-requests-h" className="text-base/[var(--leading-snug)] font-medium text-grey-950">Your requests</h2>
          <ul className="rounded-[var(--radius-card)] border border-solid border-rule bg-surface">
            {mine.map((r) => {
              const status = requestStatus(r)
              return (
                <li key={r.id} className="flex flex-wrap items-center justify-between gap-x-[16px] gap-y-[6px] border-b border-solid border-rule px-[16px] py-[12px] last:border-b-0">
                  <div className="flex min-w-0 flex-1 basis-[200px] flex-col">
                    <span className="text-sm/[var(--leading-relaxed)] text-grey-950">{asked(r)}</span>
                    <span className="figures text-xs/[var(--leading-snug)] text-grey-500">{r.when}</span>
                  </div>
                  <span className={`rounded-[var(--radius-pill)] px-[10px] text-xs/[22px] font-medium ${status.cls}`}>{status.label}</span>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {!embedded && (
        <div className="flex justify-end">
          <PeriodControls />
        </div>
      )}

      <div className="grid gap-[16px] xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <TokenUsage data={data} />
        <Activity data={data} />
      </div>

      <Card title="Daily activity" sub="Tokens you used each day">
        <DailyChart rows={data.daily} />
      </Card>

      <Card title="What used your tokens" sub="Highest use first. Open a row for more detail." right={<Segmented label="Breakdown" value={tab} onChange={setTab} options={TABS} />}>
        {tab === 'models' && <BreakdownTable rows={data.models} nameLabel="Model" countLabel="Calls" unit="call" whole={data.tokens.total} />}
        {tab === 'agents' && <BreakdownTable rows={data.agents} nameLabel="Agent" countLabel="Turns" unit="turn" whole={data.tokens.total} />}
      </Card>

      <div className="grid gap-[16px] lg:grid-cols-2">
        <Card title="By operation" sub="What your tokens were spent on">
          <RankedBars rows={data.operations} whole={data.tokens.total} />
        </Card>
        <Card title="By provider" sub="Share of your model calls">
          <RankedBars rows={data.providers} whole={data.modelCalls} unit="calls" />
        </Card>
      </div>

      {buying && (
        <SeatsDialog
          team={team}
          plan={buying}
          lock
          need={1}
          forWhom="you"
          onClose={() => setBuying(null)}
          onDone={() => {
            applyMine(buying)
            setBuying(null)
          }}
        />
      )}
    </>
  )

  if (embedded) return body

  return (
    <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-[24px] px-[16px] pt-[32px] pb-[64px] md:px-[40px]">
      <header className="flex flex-wrap items-start justify-between gap-[16px]">
        <div className="flex min-w-0 flex-1 basis-[280px] flex-col gap-[4px]">
          <div className="flex items-center gap-[12px]">
            <h1 className="text-[length:var(--text-title)]/[var(--leading-snug)] font-medium text-grey-950">Usage</h1>
            <span className="rounded-[var(--radius-pill)] border border-solid border-rule px-[10px] py-[2px] text-xs font-medium text-grey-600">Beta</span>
          </div>
          <p className="text-sm/[var(--leading-snug)] text-grey-500">Your plan, your credits and how you've used them.</p>
        </div>
        <WorkspaceSwitcher />
      </header>

      {/* For reviewing this design only. It isn't part of the product. */}
      <label className="flex flex-wrap items-center gap-x-[12px] gap-y-[6px] rounded-[var(--radius-control)] border border-dashed border-grey-400 px-[14px] py-[8px] text-sm text-grey-600">
        <Info size={15} aria-hidden />
        Design preview, not in the product. See this page as:
        <select
          value={preview}
          onChange={(e) => {
            const key = e.target.value as PreviewKey
            setPreview(key)
            team.applyPreview(key)
          }}
          className="h-[32px] min-w-0 max-w-full cursor-pointer rounded-[var(--radius-xs)] border border-solid border-rule bg-surface px-[8px] text-sm text-grey-950"
        >
          {PREVIEWS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
        </select>
      </label>

      {body}
    </div>
  )
}
