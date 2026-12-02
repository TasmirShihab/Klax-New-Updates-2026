import { useRef, useState } from 'react'
import { Building2, CreditCard, Gauge, Inbox, Package, UserRound, Users } from 'lucide-react'
import { DashboardShell } from '../components/settings/DashboardShell'
import { ProfileMenu, type SettingsSection } from '../components/settings/ProfileMenu'
import { SettingsModal, type NavGroup } from '../components/settings/SettingsModal'
import { OverviewSection } from '../components/settings/admin/OverviewSection'
import { RequestsSection, type Answered } from '../components/settings/admin/RequestsSection'
import { ReviewDialog, type Decision } from '../components/settings/admin/ReviewDialog'
import { PeopleSection } from '../components/settings/admin/PeopleSection'
import { AddPeopleDialog } from '../components/settings/admin/AddPeopleDialog'
import { Dialog, buttonDanger, buttonPrimary, buttonQuiet } from '../components/settings/Dialog'
import { PackagesSection } from '../components/settings/admin/PackagesSection'
import { OrgBillingSection } from '../components/settings/admin/OrgBillingSection'
import { BuyCreditsDialog, BuyPackagesDialog, GiveCreditsDialog } from '../components/settings/admin/CreditDialogs'
import { PLANS, CREDIT_PACK, type PlanId } from '../lib/plans'
import { admin, byId, extraUntil as seedUntil, orgInfo, people as seedPeople, requests, type OrgMember, type OrgRequest } from '../lib/org'
import { initialDetails } from '../lib/team'
import { accountInfo } from '../lib/account'

type PreviewState =
  | 'dashboard'
  | 'menu'
  | 'overview'
  | 'requests'
  | 'review'
  | 'review-short'
  | 'done'
  | 'people'
  | 'add-people'
  | 'deactivate'
  | 'packages'
  | 'buy-credits'
  | 'give-credits'
  | 'buy-packages'
  | 'billing'

/** A yes/no the admin confirms before it changes who can work or what is billed. */
type Confirm = { kind: 'deactivate' | 'activate' | 'remove'; person: OrgMember }

const STATES: { id: PreviewState; label: string }[] = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'menu', label: 'Menu' },
  { id: 'overview', label: 'Overview' },
  { id: 'requests', label: 'Requests' },
  { id: 'review', label: 'Review' },
  { id: 'review-short', label: 'Pool short' },
  { id: 'done', label: 'Answered' },
  { id: 'people', label: 'People' },
  { id: 'add-people', label: 'Add people' },
  { id: 'deactivate', label: 'Deactivate' },
  { id: 'packages', label: 'Packages' },
  { id: 'buy-credits', label: 'Buy credits' },
  { id: 'give-credits', label: 'Give credits' },
  { id: 'buy-packages', label: 'Buy packages' },
  { id: 'billing', label: 'Billing' },
]

const byIdIn = (list: OrgMember[], id: string) => list.find((p) => p.id === id)!

function outcomeOf(d: Decision, name: string) {
  const first = name.split(' ')[0]
  if (d.type === 'credits') return `Gave ${d.amount} credits · ${d.until}${d.boughtPack ? ` · bought ${CREDIT_PACK.credits} credits` : ''}`
  if (d.type === 'upgrade') return `Moved ${first} to ${PLANS[d.plan].name}`
  return 'Declined'
}

function toastOf(d: Decision, name: string) {
  if (d.type === 'credits') return `${name} got ${d.amount} extra credits. We've let them know.`
  if (d.type === 'upgrade') return `${name} is now on ${PLANS[d.plan].name}. We've let them know.`
  return `Request declined. We've let ${name.split(' ')[0]} know.`
}

/**
 * Design preview for Settings, admin flow (Priya, SELISE's admin). The switcher
 * jumps between states; every state is also reachable by clicking through.
 */
export function AdminSettingsPreview() {
  const avatarRef = useRef<HTMLButtonElement>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [section, setSection] = useState<SettingsSection | null>('overview')
  const [waiting, setWaiting] = useState<OrgRequest[]>(requests)
  const [answered, setAnswered] = useState<Answered[]>([])
  const [review, setReview] = useState<null | { request: OrgRequest; amount?: number }>(null)
  const [pool, setPool] = useState(orgInfo.pool)
  const [toast, setToast] = useState<string | null>(null)
  const [team, setTeam] = useState<OrgMember[]>(seedPeople)
  const [adding, setAdding] = useState(false)
  const [confirm, setConfirm] = useState<Confirm | null>(null)
  const [seats, setSeats] = useState<Record<PlanId, number>>(orgInfo.seats)
  const [until, setUntil] = useState<Record<string, string>>(seedUntil)
  /** Which purchase or hand-out pop-up is open; `give` carries who is pre-ticked. */
  const [money, setMoney] = useState<null | { kind: 'buy-credits' } | { kind: 'buy-packages' } | { kind: 'give'; ids: string[] }>(null)

  function give(ids: string[], amount: number, end: string) {
    setTeam((t) => t.map((p) => (ids.includes(p.id) ? { ...p, extra: p.extra + amount } : p)))
    setUntil((u) => ({ ...u, ...Object.fromEntries(ids.map((id) => [id, end])) }))
    setPool((x) => x - amount * ids.length)
  }

  function update(id: string, patch: Partial<OrgMember>) {
    setTeam((t) => t.map((p) => (p.id === id ? { ...p, ...patch } : p)))
  }

  function changePlan(p: OrgMember, plan: PlanId) {
    update(p.id, { plan })
    const delta = PLANS[plan].price - PLANS[p.plan].price
    setToast(`${p.name} is now on ${PLANS[plan].name}. Next bill ${delta >= 0 ? '+' : '−'}CHF ${Math.abs(delta)} a month.`)
  }

  function confirmDone() {
    if (!confirm) return
    const { kind, person: p } = confirm
    if (kind === 'remove') {
      setTeam((t) => t.filter((x) => x.id !== p.id))
      setToast(`${p.name} was removed from ${orgInfo.name}.`)
    } else {
      update(p.id, { active: kind === 'activate', extra: kind === 'deactivate' ? 0 : p.extra })
      if (kind === 'deactivate' && p.extra) setPool((x) => x + p.extra)
      setToast(kind === 'activate' ? `${p.name} can use Klax again.` : `${p.name} is inactive and won't be billed from ${orgInfo.nextCharge}.`)
    }
    setConfirm(null)
  }

  const nav: NavGroup[] = [
    {
      title: 'Your account',
      items: [
        { id: 'general', label: 'General', icon: UserRound },
        { id: 'usage', label: 'Usage', icon: Gauge },
      ],
    },
    {
      title: `${orgInfo.name} · Admin`,
      items: [
        { id: 'overview', label: 'Overview', icon: Building2 },
        { id: 'requests', label: 'Requests', icon: Inbox, badge: waiting.length },
        { id: 'people', label: 'People', icon: Users },
        { id: 'packages', label: 'Packages & credits', icon: Package },
        { id: 'org-billing', label: 'Billing', icon: CreditCard },
      ],
    },
  ]

  const current: PreviewState = menuOpen
    ? 'menu'
    : money
      ? money.kind === 'give' ? 'give-credits' : money.kind
      : section === 'packages'
        ? 'packages'
        : section === 'org-billing'
          ? 'billing'
        : adding
      ? 'add-people'
      : confirm
        ? 'deactivate'
        : section === 'people'
          ? 'people'
          : review
      ? review.amount ? 'review-short' : 'review'
      : toast
        ? 'done'
        : section === 'overview' || section === 'requests'
          ? section
          : 'dashboard'

  function show(state: PreviewState) {
    setMenuOpen(state === 'menu')
    setWaiting(requests)
    setAnswered([])
    setPool(orgInfo.pool)
    setToast(null)
    setTeam(seedPeople)
    setSeats(orgInfo.seats)
    setUntil(seedUntil)
    setMoney(
      state === 'buy-credits'
        ? { kind: 'buy-credits' }
        : state === 'buy-packages'
          ? { kind: 'buy-packages' }
          : state === 'give-credits'
            ? { kind: 'give', ids: ['p1', 'p2'] }
            : null,
    )
    setAdding(state === 'add-people')
    setConfirm(state === 'deactivate' ? { kind: 'deactivate', person: seedPeople.find((p) => p.id === 'p9')! } : null)
    setSection(
      state === 'dashboard' || state === 'menu'
        ? null
        : state === 'overview'
          ? 'overview'
          : state === 'people' || state === 'add-people' || state === 'deactivate'
            ? 'people'
            : state === 'billing'
              ? 'org-billing'
              : state === 'packages' || state === 'buy-credits' || state === 'give-credits' || state === 'buy-packages'
              ? 'packages'
              : 'requests',
    )
    setReview(state === 'review' ? { request: requests[0] } : state === 'review-short' ? { request: requests[0], amount: 500 } : null)
    if (state === 'done') decide(requests[0], { type: 'credits', amount: 200, until: '7 days · Nov 5', boughtPack: false })
  }

  function decide(r: OrgRequest, d: Decision) {
    const name = byId(r.memberId).name
    setWaiting((w) => w.filter((x) => x.id !== r.id))
    setAnswered((a) => [{ request: r, outcome: outcomeOf(d, name) }, ...a])
    if (d.type === 'credits') {
      setPool((p) => p + (d.boughtPack ? CREDIT_PACK.credits : 0))
      give([r.memberId], d.amount, d.until)
    }
    if (d.type === 'upgrade') setTeam((t) => t.map((p) => (p.id === r.memberId ? { ...p, plan: d.plan } : p)))
    setReview(null)
    setSection('requests')
    setToast(toastOf(d, name))
  }

  return (
    <DashboardShell
      firstName={admin.firstName}
      avatarRef={avatarRef}
      menuOpen={menuOpen}
      bellDot={waiting.length > 0}
      onAvatar={() => setMenuOpen((open) => !open)}
      onSettings={() => setSection('general')}
    >
      {menuOpen && (
        <ProfileMenu
          name={admin.name}
          email={admin.email}
          org={orgInfo.name}
          planName={PLANS.pro.name}
          admin={{ requests: waiting.length }}
          onClose={() => {
            setMenuOpen(false)
            avatarRef.current?.focus()
          }}
          onOpen={(s) => {
            setMenuOpen(false)
            setSection(s === 'billing' ? 'org-billing' : s)
          }}
        />
      )}

      {section && (
        <SettingsModal
          section={section}
          groups={nav}
          onSection={(s) => {
            setToast(null)
            setSection(s)
          }}
          onClose={() => setSection(null)}
        >
          {section === 'overview' ? (
            <OverviewSection waiting={waiting} onSection={setSection} onReview={(r) => setReview({ request: r })} />
          ) : section === 'people' ? (
            <PeopleSection
              people={team}
              onAdd={() => setAdding(true)}
              onPlan={changePlan}
              onToggle={(p) => setConfirm({ kind: p.active ? 'deactivate' : 'activate', person: p })}
              onGive={(p) => setMoney({ kind: 'give', ids: [p.id] })}
              onRemove={(p) => setConfirm({ kind: 'remove', person: p })}
            />
          ) : section === 'org-billing' ? (
            <OrgBillingSection seats={seats} onPackages={() => setSection('packages')} />
          ) : section === 'packages' ? (
            <PackagesSection
              seats={seats}
              people={team}
              pool={pool}
              extraUntil={until}
              onBuyPackages={() => setMoney({ kind: 'buy-packages' })}
              onBuyCredits={() => setMoney({ kind: 'buy-credits' })}
              onGive={() => setMoney({ kind: 'give', ids: [] })}
              onTakeBack={(p) => {
                setPool((x) => x + p.extra)
                update(p.id, { extra: 0 })
                setToast(`Took back ${p.extra} credits from ${p.name}. They're in the pool again.`)
              }}
            />
          ) : section === 'requests' ? (
            <RequestsSection waiting={waiting} answered={answered} onReview={(r) => setReview({ request: r })} />
          ) : (
            <div className="flex flex-col gap-[6px] pr-[40px]">
              <h2 className="text-[22px]/[var(--leading-snug)] font-medium text-grey-950">{nav.flatMap((g) => g.items).find((i) => i.id === section)?.label}</h2>
              <p className="text-sm text-grey-500">Designed in the next step.</p>
            </div>
          )}

          {toast && (
            <div role="status" className="sticky bottom-0 mt-[24px] flex items-center justify-between gap-[12px] rounded-[var(--radius-card)] bg-grey-900 px-[16px] py-[12px] text-sm text-white shadow-[var(--shadow-lifted)]">
              <span>{toast}</span>
              <span className="figures text-xs text-grey-200">Pool: {pool} credits</span>
            </div>
          )}
        </SettingsModal>
      )}

      {money?.kind === 'buy-credits' && (
        <BuyCreditsDialog
          pool={pool}
          card={orgInfo.card}
          details={initialDetails}
          contact={accountInfo.name}
          onClose={() => setMoney(null)}
          onBuy={(credits, price) => {
            setPool((x) => x + credits)
            setMoney(null)
            setToast(`Paid CHF ${price}. ${credits.toLocaleString('en-US')} credits added to the pool.`)
          }}
        />
      )}

      {money?.kind === 'give' && (
        <GiveCreditsDialog
          people={team}
          pool={pool}
          preselect={money.ids}
          onClose={() => setMoney(null)}
          onBuyMore={() => setMoney({ kind: 'buy-credits' })}
          onGive={(ids, amount, end) => {
            give(ids, amount, end)
            setMoney(null)
            setToast(`Gave ${amount} credits to ${ids.length === 1 ? byIdIn(team, ids[0]).name : `${ids.length} people`}. We've let them know.`)
          }}
        />
      )}

      {money?.kind === 'buy-packages' && (
        <BuyPackagesDialog
          seats={seats}
          onClose={() => setMoney(null)}
          onBuy={(add) => {
            setSeats((s) => ({ starter: s.starter + add.starter, business: s.business + add.business, pro: s.pro + add.pro }))
            setMoney(null)
            const n = add.starter + add.business + add.pro
            setToast(`Bought ${n} ${n === 1 ? 'package' : 'packages'}. Assign them in People.`)
          }}
        />
      )}

      {adding && (
        <AddPeopleDialog
          onClose={() => setAdding(false)}
          onInvite={(emails, plan) => {
            setTeam((t) => [
              ...t,
              ...emails.map((email, i) => ({
                id: `new-${Date.now()}-${i}`,
                name: email.split('@')[0].split('.').map((w) => w[0].toUpperCase() + w.slice(1)).join(' '),
                email,
                plan,
                active: true,
                today: 0,
                month: 0,
                extra: 0,
              })),
            ])
            setAdding(false)
            setToast(`Invited ${emails.length} ${emails.length === 1 ? 'person' : 'people'} on ${PLANS[plan].name}.`)
          }}
        />
      )}

      {confirm && (() => {
        const { kind, person: p } = confirm
        const first = p.name.split(' ')[0]
        const price = PLANS[p.plan].price
        const copy = {
          deactivate: {
            title: `Make ${p.name} inactive?`,
            body: `${first} won't be able to use Klax until you turn them back on. Their ${PLANS[p.plan].name} package stops being billed from ${orgInfo.nextCharge} (−CHF ${price} a month).${p.extra ? ` Their ${p.extra} unused extra credits go back to the pool.` : ''}`,
            cta: 'Make inactive',
          },
          activate: {
            title: `Turn ${p.name} back on?`,
            body: `${first} can use Klax again straight away on ${PLANS[p.plan].name}. Adds CHF ${price} a month from ${orgInfo.nextCharge}.`,
            cta: 'Turn on',
          },
          remove: {
            title: `Remove ${p.name}?`,
            body: `${first} loses access and leaves ${orgInfo.name}. Their chats and agents stay with the organisation. To bring them back, invite them again.`,
            cta: 'Remove',
          },
        }[kind]
        return (
          <Dialog
            title={copy.title}
            width={460}
            onClose={() => setConfirm(null)}
            footer={
              <>
                <button type="button" onClick={() => setConfirm(null)} className={buttonQuiet}>
                  Cancel
                </button>
                <button type="button" onClick={confirmDone} className={kind === 'activate' ? buttonPrimary : buttonDanger}>
                  {copy.cta}
                </button>
              </>
            }
          >
            <p className="text-sm/[var(--leading-relaxed)] text-grey-600">{copy.body}</p>
          </Dialog>
        )
      })()}

      {review && (
        <ReviewDialog
          key={`${review.request.id}-${review.amount ?? ''}`}
          request={review.request}
          pool={pool}
          initialAmount={review.amount}
          onClose={() => setReview(null)}
          onDecide={(d) => decide(review.request, d)}
        />
      )}

      {/* Review aid, not product UI. */}
      <div role="group" aria-label="Design preview state" className="absolute right-[16px] bottom-[16px] z-[60] flex gap-[4px] rounded-[var(--radius-pill)] border border-solid border-rule bg-surface p-[4px] shadow-[var(--shadow-lifted)]">
        {STATES.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            aria-pressed={current === id}
            onClick={() => show(id)}
            className={`h-[30px] cursor-pointer rounded-[var(--radius-pill)] px-[12px] text-xs font-medium ${
              current === id ? 'bg-grey-900 text-white' : 'text-grey-600 hover:text-grey-950'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
    </DashboardShell>
  )
}
