/**
 * The organisation as its admin sees it: who is in it, which package each
 * person has, the credit pool, and the requests waiting. Sample data.
 */
import { PLANS, type PlanId } from './plans'

export type OrgMember = {
  id: string
  name: string
  email: string
  plan: PlanId
  active: boolean
  today: number
  month: number
  extra: number
}

export const admin = { name: 'Priya Shah', firstName: 'Priya', email: 'priya.shah@selise.ch' }

export const orgInfo = {
  name: 'SELISE',
  nextCharge: 'Nov 1',
  pool: 350,
  card: 'Visa ending 4242',
  /** Packages bought, by type. A seat is free until someone is assigned to it. */
  seats: { starter: 6, business: 4, pro: 1 } as Record<PlanId, number>,
}

/** When each person's extra credits run out, where they have any. */
export const extraUntil: Record<string, string> = { p5: 'No end date' }

export const people: OrgMember[] = [
  { id: 'p1', name: 'Alex Morgan', email: 'alex.morgan@selise.ch', plan: 'starter', active: true, today: 100, month: 668, extra: 0 },
  { id: 'p2', name: 'Nadia Karim', email: 'nadia.karim@selise.ch', plan: 'starter', active: true, today: 64, month: 1390, extra: 0 },
  { id: 'p3', name: 'Jonas Weber', email: 'jonas.weber@selise.ch', plan: 'starter', active: true, today: 88, month: 1120, extra: 0 },
  { id: 'p4', name: 'Sara Islam', email: 'sara.islam@selise.ch', plan: 'business', active: true, today: 140, month: 2210, extra: 0 },
  { id: 'p5', name: 'Lukas Meier', email: 'lukas.meier@selise.ch', plan: 'business', active: true, today: 35, month: 1980, extra: 100 },
  { id: 'p6', name: 'Elena Rossi', email: 'elena.rossi@selise.ch', plan: 'business', active: true, today: 210, month: 3050, extra: 0 },
  { id: 'p7', name: 'Tahmid Hasan', email: 'tahmid.hasan@selise.ch', plan: 'business', active: true, today: 12, month: 940, extra: 0 },
  { id: 'p8', name: 'Rafi Chowdhury', email: 'rafi.chowdhury@selise.ch', plan: 'pro', active: true, today: 320, month: 6100, extra: 0 },
  { id: 'p9', name: 'Mia Keller', email: 'mia.keller@selise.ch', plan: 'starter', active: true, today: 20, month: 410, extra: 0 },
  { id: 'p10', name: 'Omar Siddiqui', email: 'omar.siddiqui@selise.ch', plan: 'starter', active: true, today: 0, month: 230, extra: 0 },
  { id: 'p11', name: 'Anika Das', email: 'anika.das@selise.ch', plan: 'starter', active: false, today: 0, month: 0, extra: 0 },
]

export type OrgRequest = {
  id: string
  memberId: string
  kind: 'credits' | 'upgrade'
  /** Credits asked for, or null for "let my admin decide". */
  amount?: number | null
  target?: PlanId
  note?: string
  /** Why they asked, in the member's situation. */
  reason: string
  when: string
}

export const requests: OrgRequest[] = [
  { id: 'r1', memberId: 'p1', kind: 'credits', amount: null, note: 'Finishing the Q4 outreach list for the sales team', reason: 'Reached daily limit', when: '2 min ago' },
  { id: 'r2', memberId: 'p2', kind: 'upgrade', target: 'business', note: 'I use Scout and Invoice chaser every day and run out by the 20th.', reason: '93% of monthly limit', when: '1 hr ago' },
  { id: 'r3', memberId: 'p3', kind: 'credits', amount: 100, reason: '88% of daily limit', when: 'Yesterday' },
]

export const byId = (id: string) => people.find((p) => p.id === id)!

/** Who holds which package, counted from active people. */
export function packageCounts() {
  const active = people.filter((p) => p.active)
  return (Object.keys(PLANS) as PlanId[]).map((id) => ({ plan: PLANS[id], count: active.filter((p) => p.plan === id).length }))
}

/** Every package bought is billed, assigned or not. */
export function monthlyBill(seats: Record<PlanId, number> = orgInfo.seats) {
  return (Object.keys(seats) as PlanId[]).reduce((sum, id) => sum + PLANS[id].price * seats[id], 0)
}

export const seatTotal = (seats: Record<PlanId, number> = orgInfo.seats) => Object.values(seats).reduce((a, b) => a + b, 0)

export const initials = (name: string) =>
  name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
