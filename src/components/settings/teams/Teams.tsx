import { WorkspaceSwitcher } from '../scope'
import { useEffect, useState } from 'react'
import { Info, Plus } from 'lucide-react'
import { Tabs, type TabItem } from '../Tabs'
import { PeopleTab } from './PeopleTab'
import { RequestsTab } from './RequestsTab'
import { UsageTab } from './UsageTab'
import { MemberUsagePanel } from './MemberUsagePanel'
import { CreditsTab, SeatsTab } from './OtherTabs'
import { AddUserDialog, ConfirmDialog, CreditAccessDialog } from './TeamDialogs'
import { SeatsDialog } from '../billing/SeatsDialog'
import { accountInfo } from '../../../lib/account'
import { BuyCreditsDialog } from '../admin/CreditDialogs'
import {
  PLAN_IDS,
  TEAM_PLANS,
  noFilters,
  num,
  today,
  type TeamTab as Tab,
  workspace,
  type Filters,
  type PlanId,
} from '../../../lib/team'
import type { TeamState } from '../../../lib/useTeamState'

type Open =
  | { kind: 'add' }
  | { kind: 'seats'; plan?: PlanId; need?: number; assign?: { ids: string[]; plan: PlanId } }
  | { kind: 'buyCredits' }
  | { kind: 'access' }
  | { kind: 'confirm'; title: string; body: string; action: string; danger?: boolean; run: () => void }
  | null

const primary = 'flex h-[40px] shrink-0 cursor-pointer items-center gap-[8px] rounded-[var(--radius-pill)] bg-grey-950 px-[18px] text-sm font-medium text-white hover:bg-grey-800'
const secondary = 'flex h-[40px] shrink-0 cursor-pointer items-center gap-[8px] rounded-[var(--radius-pill)] border border-solid border-rule bg-surface px-[16px] text-sm font-medium text-grey-900 hover:bg-grey-50'

/**
 * Admin Settings · Teams. See and give plans to people, see who uses what, answer
 * requests. Anyone's usage opens in one panel from any tab, so a decision can
 * start wherever the admin is.
 */
export function Teams({ team, onOpenRequests }: { team: TeamState; onOpenRequests?: (count: number) => void }) {
  const { tab, setTab, people, setPeople, invites, setInvites, seats, setSeats, pool, free, requests, setRequests, closeRequests } = team
  const [filters, setFilters] = useState<Filters>(noFilters)
  const [open, setOpen] = useState<Open>(null)
  const [viewing, setViewing] = useState<{ id: string; list: string[] } | null>(null)
  const [toast, setToast] = useState('')

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 4000)
    return () => clearTimeout(t)
  }, [toast])

  const openRequests = requests.filter((r) => r.status === 'open')
  useEffect(() => onOpenRequests?.(openRequests.length), [openRequests.length, onOpenRequests])
  const asks = Object.fromEntries(openRequests.map((r) => [r.personId, r.kind]))

  const nameOf = (ids: string[]) => {
    if (ids.length > 1) return `${ids.length} people`
    return people.find((p) => p.id === ids[0])?.name ?? invites.find((i) => i.id === ids[0])?.email ?? ''
  }

  /** Giving a plan to someone inactive also switches them on. */
  function applyPlan(ids: string[], plan: PlanId | null) {
    setPeople((list) => list.map((p) => (ids.includes(p.id) ? { ...p, plan, active: plan ? true : p.active } : p)))
    setInvites((list) => list.map((i) => (ids.includes(i.id) ? { ...i, plan } : i)))
    if (plan) closeRequests(ids, `Moved to ${TEAM_PLANS[plan].name}`)
    setToast(plan ? `${nameOf(ids)} ${ids.length > 1 ? 'are' : 'is'} now on ${TEAM_PLANS[plan].name}` : `Plan removed from ${nameOf(ids)}`)
  }

  function assign(ids: string[], plan: PlanId | null) {
    if (!plan) return applyPlan(ids, null)
    const moving = ids.filter((id) => (people.find((p) => p.id === id) ?? invites.find((i) => i.id === id))?.plan !== plan)
    const short = moving.length - free[plan]
    if (short > 0) setOpen({ kind: 'seats', plan, need: short, assign: { ids: moving, plan } })
    else applyPlan(moving, plan)
  }

  /** Active ones go off at once with a confirm; inactive ones come back without one. */
  function toggle(ids: string[]) {
    const target = people.filter((p) => ids.includes(p.id))
    if (!target.length) return
    const turningOff = target.some((p) => p.active)
    const run = () => {
      setPeople((list) => list.map((p) => (ids.includes(p.id) ? { ...p, active: !turningOff, plan: turningOff ? null : p.plan, creditAccess: turningOff ? false : p.creditAccess } : p)))
      setToast(`${nameOf(ids)} ${turningOff ? 'deactivated' : 'activated'}`)
      setOpen(null)
    }
    if (!turningOff) return run()
    setOpen({
      kind: 'confirm',
      title: `Deactivate ${nameOf(ids)}?`,
      body: "They lose access to Klax and their seat becomes free for someone else. You can activate them again later.",
      action: 'Deactivate',
      run,
    })
  }

  function remove(id: string) {
    const p = people.find((x) => x.id === id)!
    setOpen({
      kind: 'confirm',
      title: `Remove ${p.name}?`,
      body: `They lose access to ${workspace}. Their seat becomes free.`,
      action: 'Remove',
      danger: true,
      run: () => {
        setPeople((list) => list.filter((x) => x.id !== id))
        setRequests((list) => list.filter((r) => r.personId !== id))
        setToast(`${p.name} removed`)
        setOpen(null)
      },
    })
  }

  /** The pool is shared, so giving credits is only ever a yes or no per person. */
  function setAccess(ids: string[], on: boolean) {
    setPeople((list) => list.map((p) => (ids.includes(p.id) && p.active ? { ...p, creditAccess: on } : p)))
    if (on) closeRequests(ids, 'Given credit access')
    setToast(on ? `${nameOf(ids)} can use shared credits` : `${nameOf(ids)} can no longer use shared credits`)
  }

  const tabs: TabItem<Tab>[] = [
    { id: 'people', label: 'People', count: people.length + invites.length },
    { id: 'usage', label: 'Usage' },
    { id: 'requests', label: 'Requests', count: openRequests.length, urgent: true },
    /* Seats and Credits are hidden for now. Buying lives on Plans & Billing. */
  ]

  /* For reviewing this design only: Teams as an organisation that hasn't bought a seat yet. */
  const [fresh, setFresh] = useState<{ seats: typeof seats; people: typeof people; invites: typeof invites; details: typeof team.details } | null>(null)
  function previewFresh(on: boolean) {
    if (on && !fresh) {
      setFresh({ seats, people, invites, details: team.details })
      setSeats({ starter: 0, business: 0, pro: 0 })
      setPeople((list) => list.map((p) => ({ ...p, plan: null })))
      setInvites((list) => list.map((i) => ({ ...i, plan: null })))
      team.setDetails({ company: '', address: '', vat: '', email: '' })
    } else if (!on && fresh) {
      setSeats(fresh.seats)
      setPeople(fresh.people)
      setInvites(fresh.invites)
      team.setDetails(fresh.details)
      setFresh(null)
    }
  }

  const viewed = viewing && people.find((p) => p.id === viewing.id)
  const freeLine = PLAN_IDS.map((id) => `${TEAM_PLANS[id].name} ${free[id]}`).join(' · ')

  return (
    <div className="mx-auto flex w-full max-w-[1120px] flex-col px-[16px] pt-[32px] pb-[64px] md:px-[40px]">
      <header className="flex flex-wrap items-start justify-between gap-[16px]">
        <div className="flex min-w-0 flex-col gap-[4px]">
          <h1 className="text-[length:var(--text-title)]/[var(--leading-snug)] font-medium text-grey-950">Teams</h1>
          <p className="text-sm/[var(--leading-snug)] text-grey-500">Manage who's in your workspace, their plans and their credits.</p>
        </div>
        <div className="flex flex-wrap items-center gap-[8px]">
          <WorkspaceSwitcher />
          {tab === 'people' && (
            <button type="button" onClick={() => setOpen({ kind: 'add' })} className={primary}>
              <Plus size={16} aria-hidden /> Add user
            </button>
          )}
          {(tab === 'requests' || tab === 'usage') && (
            <>
              <button type="button" onClick={() => setOpen({ kind: 'seats' })} className={secondary}>
                Buy seats
              </button>
              <button type="button" onClick={() => setOpen({ kind: 'buyCredits' })} className={secondary}>
                Buy credits
              </button>
            </>
          )}
          {tab === 'seats' && (
            <button type="button" onClick={() => setOpen({ kind: 'seats' })} className={primary}>
              <Plus size={16} aria-hidden /> Buy seats
            </button>
          )}
          {tab === 'credits' && (
            <>
              <button type="button" onClick={() => setOpen({ kind: 'access' })} className={secondary}>
                Manage access
              </button>
              <button type="button" onClick={() => setOpen({ kind: 'buyCredits' })} className={primary}>
                <Plus size={16} aria-hidden /> Buy credits
              </button>
            </>
          )}
        </div>
      </header>

      {/* For reviewing this design only. It isn't part of the product. */}
      <label className="mt-[20px] flex flex-wrap items-center gap-x-[12px] gap-y-[6px] rounded-[var(--radius-control)] border border-dashed border-grey-400 px-[14px] py-[8px] text-sm text-grey-600">
        <Info size={15} aria-hidden />
        Design preview, not in the product. See this page as:
        <select
          value={fresh ? 'none' : 'bought'}
          onChange={(e) => previewFresh(e.target.value === 'none')}
          className="h-[32px] min-w-0 max-w-full cursor-pointer rounded-[var(--radius-xs)] border border-solid border-rule bg-surface px-[8px] text-sm text-grey-950"
        >
          <option value="bought">Seats bought</option>
          <option value="none">No seats bought yet</option>
        </select>
      </label>

      <div className="mt-[24px]">
        <Tabs label="Teams" idPrefix="team-tab" tabs={tabs} value={tab} onChange={setTab} />
      </div>

      <div className="pt-[24px]" role="tabpanel" aria-labelledby={`team-tab-${tab}`}>
        {(tab === 'people' || tab === 'usage' || tab === 'requests') && (
          <p className="figures pb-[16px] text-sm/[var(--leading-snug)] text-grey-600">
            Free to assign: {freeLine} · <span className="whitespace-nowrap">{num(pool)} shared credits</span>
          </p>
        )}
        {tab === 'usage' && <UsageTab people={people} mine={team.myCredits} onOpen={(id, list) => setViewing({ id, list })} />}
        {tab === 'requests' && (
          <RequestsTab
            requests={requests}
            people={people}
            free={free}
            onUpgrade={(r, plan) => assign([r.personId], plan)}
            onAccess={(r, on) => setAccess([r.personId], on)}
            onViewUsage={(r) => setViewing({ id: r.personId, list: openRequests.map((x) => x.personId) })}
            onDecline={(r) => {
              const name = nameOf([r.personId])
              setOpen({
                kind: 'confirm',
                title: `Decline ${name}'s request?`,
                body: "They'll be told it was declined and can ask again later.",
                action: 'Decline',
                danger: true,
                run: () => {
                  closeRequests([r.personId], 'Declined')
                  setToast(`Request from ${name} declined`)
                  setOpen(null)
                },
              })
            }}
          />
        )}
        {tab === 'people' && (
          <div className="flex flex-col gap-[16px]">
            <PeopleTab
              people={people}
              invites={invites}
              free={free}
              asks={asks}
              onOpenRequests={() => setTab('requests')}
              onViewUsage={(id) => setViewing({ id, list: [id] })}
              filters={filters}
              onFilters={setFilters}
              onAssign={assign}
              onAccess={setAccess}
              onToggle={toggle}
              onRemove={remove}
              onResend={(i) => setToast(`Invite sent again to ${i.email}`)}
              onCancelInvite={(i) =>
                setOpen({
                  kind: 'confirm',
                  title: 'Cancel this invite?',
                  body: `${i.email} won't be able to join with it.${i.plan ? ' The seat becomes free.' : ''}`,
                  action: 'Cancel invite',
                  danger: true,
                  run: () => {
                    setInvites((list) => list.filter((x) => x.id !== i.id))
                    setToast('Invite cancelled')
                    setOpen(null)
                  },
                })
              }
            />
          </div>
        )}
        {tab === 'seats' && (
          <SeatsTab
            seats={seats}
            free={free}
            periods={team.periods}
            onPeriod={(plan, b) => team.setPeriods((all) => ({ ...all, [plan]: b }))}
            onBuy={(plan) => setOpen({ kind: 'seats', plan })}
            onViewPeople={(plan) => {
              setFilters({ ...noFilters, plan })
              setTab('people')
            }}
          />
        )}
        {tab === 'credits' && <CreditsTab people={people} pool={pool} onManage={() => setOpen({ kind: 'access' })} onRemove={(p) => setAccess([p.id], false)} />}
      </div>

      {viewed && viewing && (
        <MemberUsagePanel
          person={viewed}
          list={viewing.list}
          mine={team.myCredits}
          pool={pool}
          free={free}
          ask={asks[viewed.id]}
          blocked={open !== null}
          onStep={(id) => setViewing({ ...viewing, id })}
          onAssign={(plan) => assign([viewed.id], plan)}
          onAccess={(on) => setAccess([viewed.id], on)}
          onOpenRequests={() => {
            setViewing(null)
            setTab('requests')
          }}
          onClose={() => setViewing(null)}
        />
      )}
      {open?.kind === 'add' && (
        <AddUserDialog
          free={free}
          seats={seats}
          existing={[...people.map((p) => p.email), ...invites.map((i) => i.email)]}
          details={team.details}
          card={team.card}
          contact={accountInfo.name}
          onClose={() => setOpen(null)}
          onInvite={(user, billing) => {
            /* Billing details come back only when a seat was bought with the invite. */
            if (billing && user.plan) {
              const plan = user.plan
              setSeats((s) => ({ ...s, [plan]: s[plan] + 1 }))
              team.setDetails(billing)
            }
            const name = `${user.firstName} ${user.lastName}`
            setInvites((list) => [{ id: `new-${Date.now()}`, email: user.email, name, role: user.role, plan: user.plan, invitedOn: today }, ...list])
            setTab('people')
            setFilters({ ...noFilters, login: 'invited' })
            setToast(billing ? `Seat bought. Invite sent to ${name}` : `Invite sent to ${name}`)
            setOpen(null)
          }}
        />
      )}
      {open?.kind === 'seats' && (
        <SeatsDialog
          team={team}
          plan={open.plan}
          lock={!!open.assign}
          need={open.need}
          forWhom={open.assign ? nameOf(open.assign.ids) : undefined}
          onClose={() => setOpen(null)}
          onDone={(_, message) => {
            if (open.assign) applyPlan(open.assign.ids, open.assign.plan)
            else setToast(message)
            setOpen(null)
          }}
        />
      )}
      {open?.kind === 'buyCredits' && (
        <BuyCreditsDialog
          pool={pool}
          card={team.card}
          cardExpiry={team.cardExpiry}
          details={team.details}
          contact={accountInfo.name}
          onClose={() => setOpen(null)}
          onBuy={(credits, price, saved) => {
            if (saved) team.setDetails(saved)
            team.buyCredits(credits, price)
            setToast(`${num(credits)} credits added to your pool`)
            setOpen(null)
          }}
        />
      )}
      {open?.kind === 'access' && (
        <CreditAccessDialog
          people={people}
          pool={pool}
          onClose={() => setOpen(null)}
          onSave={(ids) => {
            setPeople((list) => list.map((p) => (p.active ? { ...p, creditAccess: ids.includes(p.id) } : p)))
            closeRequests(ids, 'Given credit access')
            setToast(`${ids.length} ${ids.length === 1 ? 'person' : 'people'} can use shared credits`)
            setOpen(null)
          }}
        />
      )}
      {open?.kind === 'confirm' && <ConfirmDialog title={open.title} body={open.body} action={open.action} danger={open.danger} onConfirm={open.run} onClose={() => setOpen(null)} />}

      <div role="status" aria-live="polite" className="pointer-events-none fixed bottom-[24px] left-1/2 z-[60] w-max max-w-[calc(100vw-32px)] -translate-x-1/2">
        {toast && <p className="rounded-[var(--radius-pill)] bg-grey-950 px-[18px] py-[10px] text-sm text-white shadow-[var(--shadow-lifted)]">{toast}</p>}
      </div>
    </div>
  )
}
