import { useEffect, useRef, useState } from 'react'
import { ChevronDown, ChevronUp, X } from 'lucide-react'
import { Switch } from '../account/parts'
import { CreditCard, Notice } from '../personal/PersonalUsage'
import { Activity, Card, Segmented } from '../usage/AdminUsage'
import { BreakdownTable } from '../usage/BreakdownTable'
import { DailyChart } from '../usage/DailyChart'
import { Avatar } from './Popover'
import { PlanPicker } from './PlanPicker'
import { StatusPill } from './PeopleTab'
import { statsOf, usageOf } from '../../../lib/memberUsage'
import { DAILY_RENEWS, MONTHLY_RENEWS, type MyCredits } from '../../../lib/personalUsage'
import { TEAM_PLANS, initials, num, shortDate, type Person, type PlanId } from '../../../lib/team'

type Tab = 'models' | 'agents'
const TABS: { id: Tab; label: string }[] = [
  { id: 'models', label: 'Models' },
  { id: 'agents', label: 'Agents' },
]

const step = 'flex size-[32px] cursor-pointer items-center justify-center rounded-[var(--radius-pill)] text-grey-600 hover:bg-grey-100 hover:text-grey-950 disabled:cursor-not-allowed disabled:text-grey-200 disabled:hover:bg-transparent'

/**
 * One person's usage, beside the list it came from, so the admin can read it, act
 * on it and step to the next person without losing their place. Same cards as that
 * person's own Usage page, plus what the numbers suggest and the two controls that
 * answer it.
 */
export function MemberUsagePanel({
  person: p,
  list,
  mine,
  pool,
  free,
  ask,
  blocked,
  onStep,
  onAssign,
  onAccess,
  onOpenRequests,
  onClose,
}: {
  person: Person
  /** The people being walked through, in the order the admin sees them. */
  list: string[]
  mine: MyCredits
  pool: number
  free: Record<PlanId, number>
  ask?: 'upgrade' | 'credits'
  /** A dialog is open on top, so Esc belongs to it. */
  blocked: boolean
  onStep: (id: string) => void
  onAssign: (plan: PlanId | null) => void
  onAccess: (on: boolean) => void
  onOpenRequests: () => void
  onClose: () => void
}) {
  const [tab, setTab] = useState<Tab>('models')
  const panel = useRef<HTMLDivElement>(null)
  const controls = useRef<HTMLDivElement>(null)

  const plan = p.plan ? TEAM_PLANS[p.plan] : null
  const stats = statsOf(p, mine)
  const usage = usageOf(p.id)
  const at = list.indexOf(p.id)

  useEffect(() => {
    panel.current?.focus()
    panel.current?.scrollTo({ top: 0 })
  }, [p.id])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      /* An open plan menu takes Esc first. */
      if (e.key === 'Escape' && !blocked && !controls.current?.querySelector('[aria-expanded="true"]')) onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [blocked, onClose])

  const limitTone = (used: number, max: number) => (used >= max ? 'limit' : used / max >= 0.8 ? 'near' : 'ok')

  return (
    <div className="absolute inset-0 z-50 flex justify-end bg-grey-950/20" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-label={`Usage for ${p.name}`} className="flex h-full w-full max-w-[600px] flex-col overflow-y-auto bg-surface shadow-[var(--shadow-lifted)] outline-none">
        <header className="sticky top-0 z-30 flex flex-col gap-[14px] border-b border-solid border-rule bg-surface p-[16px] md:px-[24px]">
          <div className="flex items-center gap-[12px]">
            <Avatar name={initials(p.name)} />
            <div className="flex min-w-0 flex-1 flex-col">
              <h2 className="truncate text-[length:var(--text-lg)]/[var(--leading-snug)] font-medium text-grey-950">{p.name}</h2>
              <span title={p.email} className="truncate text-xs/[var(--leading-snug)] text-grey-500">{p.email}</span>
            </div>
            <div className="flex shrink-0 items-center gap-[2px]">
              <button type="button" aria-label="Previous person" disabled={at <= 0} onClick={() => onStep(list[at - 1])} className={step}><ChevronUp size={18} aria-hidden /></button>
              <button type="button" aria-label="Next person" disabled={at < 0 || at >= list.length - 1} onClick={() => onStep(list[at + 1])} className={step}><ChevronDown size={18} aria-hidden /></button>
              <button type="button" aria-label="Close" onClick={onClose} className={step}><X size={18} aria-hidden /></button>
            </div>
          </div>

          <div ref={controls} className="flex flex-wrap items-center gap-x-[20px] gap-y-[10px]">
            <PlanPicker value={p.plan} free={free} label={`Plan for ${p.name}`} className="w-[196px]" onPick={onAssign} />
            {p.active ? (
              <div className="flex items-center gap-[10px]">
                <span className="text-sm whitespace-nowrap text-grey-800">Credit access</span>
                <Switch on={p.creditAccess} label={`${p.name} can use shared credits`} onChange={() => onAccess(!p.creditAccess)} />
              </div>
            ) : (
              <StatusPill active={false} />
            )}
            {ask && (
              <button type="button" onClick={onOpenRequests} title="See this request" className="cursor-pointer rounded-[var(--radius-pill)] bg-caution-tint px-[8px] text-xs/[20px] font-medium whitespace-nowrap text-caution hover:underline">
                {ask === 'upgrade' ? 'Upgrade request' : 'Credit request'}
              </button>
            )}
          </div>
        </header>

        <div className="@container flex flex-col gap-[16px] p-[16px] md:p-[24px]">
          {stats.signal && <Notice tone={stats.signal.tone} title={stats.signal.title} body={stats.signal.body} />}

          <div className="grid grid-cols-1 gap-[16px] @lg:grid-cols-2">
            {plan && (
              <>
                <CreditCard title="Today" left={Math.max(plan.dailyCredits - stats.credits.today, 0)} used={Math.min(stats.credits.today, plan.dailyCredits)} max={plan.dailyCredits} state={limitTone(stats.credits.today, plan.dailyCredits)} foot={`Renews ${DAILY_RENEWS}`} />
                <CreditCard title="This month" left={Math.max(plan.monthlyCredits - stats.credits.month, 0)} used={Math.min(stats.credits.month, plan.monthlyCredits)} max={plan.monthlyCredits} state={limitTone(stats.credits.month, plan.monthlyCredits)} foot={`Renews on ${MONTHLY_RENEWS}`} />
              </>
            )}
            <div className="@lg:col-span-2">
              <section aria-label="Shared credits" className="flex flex-wrap items-center justify-between gap-x-[16px] gap-y-[4px] rounded-[var(--radius-card)] border border-solid border-rule bg-surface p-[16px] md:px-[20px]">
                <h3 className="text-sm/[var(--leading-relaxed)] font-medium text-grey-950">Shared credits</h3>
                <p className="figures text-sm/[var(--leading-snug)] text-grey-600">
                  {p.creditAccess ? `${num(p.creditsUsed)} used · ${num(pool)} left in the pool` : p.creditsUsed ? `${num(p.creditsUsed)} used · no access now` : 'No access'}
                </p>
              </section>
            </div>
          </div>

          {usage.tokens.total > 0 ? (
            <>
              <Card title="Daily activity" sub="Tokens used each day">
                <DailyChart rows={usage.daily} />
              </Card>
              <Card title="What used the tokens" sub="Highest use first" right={<Segmented label="Breakdown" value={tab} onChange={setTab} options={TABS} />}>
                {tab === 'models' && <BreakdownTable rows={usage.models} nameLabel="Model" countLabel="Calls" unit="call" whole={usage.tokens.total} />}
                {tab === 'agents' && <BreakdownTable rows={usage.agents} nameLabel="Agent" countLabel="Turns" unit="turn" whole={usage.tokens.total} />}
              </Card>
              <Activity data={usage} />
            </>
          ) : (
            <p className="rounded-[var(--radius-card)] border border-solid border-rule px-[16px] py-[32px] text-center text-sm text-grey-600">
              No usage this week. Last login: {shortDate(p.lastLogin)}.
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
