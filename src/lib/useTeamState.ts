import { useCallback, useState } from 'react'
import { initialIntegrations, type Integration } from './integrations'
import type { RequestDraft } from '../components/settings/personal/RequestUpgradeDialog'
import { REASONS, limitState, type MyCredits, type PreviewKey } from './personalUsage'
import { orgInfo } from './org'
import {
  ME_ID,
  PLAN_IDS,
  initialDetails,
  initialInvites,
  initialInvoices,
  initialPeople,
  initialPool,
  initialRequests,
  initialSeats,
  type PlanPeriods,
  type BillingDetails,
  type Invite,
  type Invoice,
  type Person,
  type PlanId,
  type TeamTab,
  type UpdateRequest,
} from './team'

/**
 * What the Settings pages share, so a seat bought on one shows on another and an
 * app connected in Integrations appears in Tool permissions. Held in memory until
 * there is a backend.
 */
export type AccountTab = 'profile' | 'security' | 'personalization' | 'tools' | 'subscription' | 'models'

export function useTeamState() {
  const [people, setPeople] = useState<Person[]>(initialPeople)
  const [invites, setInvites] = useState<Invite[]>(initialInvites)
  const [seats, setSeats] = useState(initialSeats)
  /** Plans set not to renew. Their seats stay until the next bill date, then end. */
  const [cancelled, setCancelled] = useState<Record<PlanId, boolean>>({ starter: false, business: false, pro: false })
  const [pool, setPool] = useState(initialPool)
  const [periods, setPeriods] = useState<PlanPeriods>({ starter: 'monthly', business: 'monthly', pro: 'monthly' })
  const [card, setCard] = useState(orgInfo.card)
  const [cardExpiry, setCardExpiry] = useState('08 / 2028')
  const [details, setDetails] = useState<BillingDetails>(initialDetails)
  const [invoices, setInvoices] = useState<Invoice[]>(initialInvoices)
  const [tab, setTab] = useState<TeamTab>('people')
  const [integrations, setIntegrations] = useState<Integration[]>(initialIntegrations)
  const [requests, setRequests] = useState<UpdateRequest[]>(initialRequests)
  const [myCredits, setMyCredits] = useState<MyCredits>({ today: 42, month: 640 })
  const [accountTab, setAccountTab] = useState<AccountTab>('profile')
  const [requestOpen, setRequestOpen] = useState(false)

  const free = Object.fromEntries(
    PLAN_IDS.map((id) => [id, Math.max(0, seats[id] - people.filter((p) => p.plan === id).length - invites.filter((i) => i.plan === id).length)]),
  ) as Record<PlanId, number>

  /** Credit packs are charged once, when bought, so each gets its own invoice. */
  const buyCredits = useCallback((credits: number, price: number) => {
    setPool((v) => v + credits)
    setInvoices((list) => {
      const next = Number(list[0].id.split('-').pop()) + 1
      return [{ id: `INV-2026-${String(next).padStart(4, '0')}`, date: 'Nov 1, 2026', kind: 'credits', what: `Credits · ${credits.toLocaleString('en-US')}`, amount: price, status: 'Paid' }, ...list]
    })
  }, [])

  /** A plan or credits given in any way answers what that person asked for. */
  const closeRequests = useCallback(
    (ids: string[], outcome: string) => setRequests((list) => list.map((r) => (r.status === 'open' && ids.includes(r.personId) ? { ...r, status: 'handled', outcome, when: 'Just now' } : r))),
    [],
  )

  const me = people.find((p) => p.id === ME_ID)!
  const myReason = REASONS[limitState(me.plan, myCredits)]

  function sendRequest(draft: RequestDraft) {
    setRequests((list) => [{ id: `req-${list.length + 1}-${draft.kind}`, personId: ME_ID, ...draft, note: draft.note || undefined, reason: myReason, when: 'Just now', status: 'open' }, ...list])
    setRequestOpen(false)
  }

  /** For reviewing the design: puts the signed-in person in any of their states. */
  function applyPreview(key: PreviewKey) {
    const setMe = (plan: PlanId | null, creditAccess: boolean) => setPeople((list) => list.map((p) => (p.id === ME_ID ? { ...p, plan, creditAccess } : p)))
    const seedRequest = (extra: Partial<UpdateRequest>) =>
      setRequests((list) => [
        { id: `preview-${key}`, personId: ME_ID, kind: 'upgrade', target: 'business', reason: 'Reached daily limit', when: 'Just now', status: 'handled', ...extra },
        ...list.filter((r) => r.personId !== ME_ID),
      ])
    const clearMine = () => setRequests((list) => list.filter((r) => r.personId !== ME_ID))
    const out = { today: 100, month: 900 }
    setPool(key === 'empty' ? 0 : initialPool)

    if (key === 'normal') { setMe('starter', true); setMyCredits({ today: 42, month: 640 }); clearMine() }
    if (key === 'near') { setMe('starter', false); setMyCredits({ today: 86, month: 1210 }); clearMine() }
    if (key === 'daily') { setMe('starter', false); setMyCredits(out); clearMine() }
    if (key === 'monthly') { setMe('starter', false); setMyCredits({ today: 60, month: 1500 }); clearMine() }
    if (key === 'shared') { setMe('starter', true); setMyCredits(out); clearMine() }
    if (key === 'empty') { setMe('starter', true); setMyCredits(out); clearMine() }
    if (key === 'none') { setMe(null, false); setMyCredits({ today: 0, month: 0 }); clearMine() }
    if (key === 'pending') { setMe('starter', false); setMyCredits(out); seedRequest({ status: 'open' }) }
    if (key === 'upgraded') { setMe('business', false); setMyCredits(out); seedRequest({ outcome: 'Moved to Business Standard' }) }
    if (key === 'credits') { setMe('starter', true); setMyCredits(out); seedRequest({ kind: 'credits', target: undefined, outcome: 'Given credit access' }) }
    if (key === 'declined') { setMe('starter', false); setMyCredits(out); seedRequest({ outcome: 'Declined' }) }
  }

  return { requests, setRequests, closeRequests, myCredits, myReason, sendRequest, applyPreview, accountTab, setAccountTab, requestOpen, setRequestOpen, people, setPeople, invites, setInvites, seats, setSeats, cancelled, setCancelled, pool, setPool, periods, setPeriods, card, setCard, cardExpiry, setCardExpiry, details, setDetails, invoices, tab, setTab, integrations, setIntegrations, free, buyCredits }
}

export type TeamState = ReturnType<typeof useTeamState>
