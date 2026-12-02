/**
 * The Teams page: who is in the workspace, which plan each person has, the seats
 * bought and the credit pool. Values marked `screenshot` come from
 * the live Admin screen; the rest is sample data. Credit limits and the yearly
 * price are placeholders until the client confirms them.
 */
import { PLANS, type PlanId } from './plans'

export type { PlanId }

export type TeamPlan = { id: PlanId; name: string; price: number; dailyCredits: number; monthlyCredits: number }

/* Prices and names: screenshot. */
export const TEAM_PLANS: Record<PlanId, TeamPlan> = {
  starter: { ...PLANS.starter, price: 19.9 },
  business: { ...PLANS.business, price: 99 },
  pro: { ...PLANS.pro, name: 'Business Pro', price: 199 },
}

export const PLAN_IDS = Object.keys(TEAM_PLANS) as PlanId[]

/** Placeholder: a year costs ten months. */
export const YEARLY_MONTHS = 10

export type Billing = 'monthly' | 'yearly'

export type Person = {
  id: string
  name: string
  email: string
  plan: PlanId | null
  active: boolean
  /** Credits are one shared pool. The admin only decides who may use it. */
  creditAccess: boolean
  creditsUsed: number
  lastLogin: string | null
  joined: string
}

export type Role = 'Member' | 'Admin'

export type Invite = { id: string; email: string; plan: PlanId | null; invitedOn: string; name?: string; role?: Role }

export const workspace = 'SELISE Management'
export const today = '2026-10-31'

/** The signed-in person, who appears in the team like anyone else. */
export const ME_ID = 'me'

export const initialSeats: Record<PlanId, number> = { starter: 7, business: 4, pro: 0 }
/* The two sample packs on the invoices (6,000) less what people have used (375). */
export const initialPool = 5625

const person = (id: string, name: string, email: string, plan: PlanId | null, lastLogin: string | null, joined: string, extra: Partial<Person> = {}): Person => ({
  id,
  name,
  email: `${email}@selisegroup.com`,
  plan,
  active: lastLogin !== null,
  creditAccess: false,
  creditsUsed: 0,
  lastLogin,
  joined,
  ...extra,
})

export const initialPeople: Person[] = [
  /* Names, emails, last logins and status: screenshot. Plans and credits: sample. */
  person('a1', 'Alif Chowdhury', 'alif.chowdhury', 'starter', '2026-09-18', '2026-03-02'),
  person('a2', 'Alvi Ehsan', 'alvi.ehsan', 'business', '2026-10-27', '2026-01-12'),
  person('a3', 'Alvi E', 'alvi.ehsan+200', null, '2026-10-27', '2026-06-20'),
  person('a4', 'Andreas Kimpouropoulos', 'andreas.kimpouropoulos', 'business', '2026-10-21', '2026-02-08', { creditAccess: true, creditsUsed: 180 }),
  person('a5', 'Arijit Saha', 'arijit.saha', null, null, '2026-08-14'),
  person('a6', 'Deepsika Chhetri', 'deepsika.chhetri', 'starter', '2026-10-30', '2026-04-27'),
  /* Sample, so the list has a second page. */
  person(ME_ID, 'James Carter', 'james.carter', 'starter', '2026-11-01', '2026-01-12', { creditAccess: true, creditsUsed: 40 }),
  person('s1', 'Anika Das', 'anika.das', null, null, '2026-09-30'),
  person('s2', 'Elena Rossi', 'elena.rossi', 'business', '2026-10-30', '2026-01-19'),
  person('s3', 'Jonas Weber', 'jonas.weber', 'starter', '2026-10-29', '2026-05-11'),
  person('s4', 'Lukas Meier', 'lukas.meier', 'business', '2026-10-28', '2026-02-23', { creditAccess: true, creditsUsed: 0 }),
  person('s5', 'Mia Keller', 'mia.keller', null, '2026-10-26', '2026-07-06', { creditAccess: true, creditsUsed: 155 }),
  person('s6', 'Nadia Karim', 'nadia.karim', 'starter', '2026-10-31', '2026-03-15'),
  person('s7', 'Omar Siddiqui', 'omar.siddiqui', null, '2026-10-12', '2026-08-03'),
  person('s8', 'Rafi Chowdhury', 'rafi.chowdhury', 'starter', '2026-10-24', '2026-04-02'),
  person('s9', 'Sara Islam', 'sara.islam', null, '2026-10-08', '2026-09-09'),
  person('s10', 'Tahmid Hasan', 'tahmid.hasan', null, '2026-10-15', '2026-06-01'),
]

/* Emails: screenshot, where they had no name and no login. Dates: sample. */
export const initialInvites: Invite[] = [
  { id: 'i1', email: 'shabib.ally+600@selisegroup.com', plan: null, invitedOn: '2026-10-29' },
  { id: 'i2', email: 'shabib.ally+202@selisegroup.com', plan: null, invitedOn: '2026-10-27' },
  { id: 'i3', email: 'shabib.ally+500@selisegroup.com', plan: null, invitedOn: '2026-10-27' },
  { id: 'i4', email: 'shabib.ally+601@selisegroup.com', plan: null, invitedOn: '2026-10-22' },
]

export type TeamTab = 'people' | 'usage' | 'invited' | 'requests' | 'seats' | 'credits'

export const NEXT_BILL_DATE = 'Dec 1, 2026'

export type BillingDetails = { company: string; address: string; vat: string; email: string }

/* Sample. */
export const initialDetails: BillingDetails = {
  company: 'SELISE Digital Platforms AG',
  address: 'Hardturmstrasse 161, 8005 Zürich, Switzerland',
  vat: 'CHE-123.456.789 MWST',
  email: 'finance@selise.ch',
}

export type Invoice = { id: string; date: string; kind: 'seats' | 'credits'; what: string; amount: number; status: 'Paid' }

/* Sample, newest first. Seat amounts follow the prices above. */
export const initialInvoices: Invoice[] = [
  { id: 'INV-2026-0049', date: 'Nov 1, 2026', kind: 'seats', what: 'Seats · November', amount: 535.3, status: 'Paid' },
  { id: 'INV-2026-0048', date: 'Oct 21, 2026', kind: 'credits', what: 'Credits · 1,000', amount: 100, status: 'Paid' },
  { id: 'INV-2026-0047', date: 'Oct 1, 2026', kind: 'seats', what: 'Seats · October', amount: 535.3, status: 'Paid' },
  { id: 'INV-2026-0046', date: 'Sep 12, 2026', kind: 'credits', what: 'Credits · 5,000', amount: 450, status: 'Paid' },
  { id: 'INV-2026-0045', date: 'Sep 1, 2026', kind: 'seats', what: 'Seats · September', amount: 416.4, status: 'Paid' },
  { id: 'INV-2026-0044', date: 'Aug 1, 2026', kind: 'seats', what: 'Seats · August', amount: 396.5, status: 'Paid' },
  { id: 'INV-2026-0043', date: 'Jul 1, 2026', kind: 'seats', what: 'Seats · July', amount: 396.5, status: 'Paid' },
  { id: 'INV-2026-0042', date: 'Jun 1, 2026', kind: 'seats', what: 'Seats · June', amount: 297, status: 'Paid' },
]

export type UpdateRequest = {
  id: string
  personId: string
  kind: 'upgrade' | 'credits'
  /** The plan they asked for. */
  target?: PlanId
  note?: string
  /** Why they asked, in their situation. */
  reason: string
  when: string
  status: 'open' | 'handled'
  outcome?: string
  /** The person has dismissed the answer, so it no longer shows as news. */
  seen?: boolean
}

/* Sample. */
export const initialRequests: UpdateRequest[] = [
  { id: 'r1', personId: 'a6', kind: 'upgrade', target: 'business', note: 'I run out before lunch most days.', reason: 'Reached daily limit', when: '2 hr ago', status: 'open' },
  { id: 'r2', personId: 'a3', kind: 'upgrade', target: 'starter', reason: 'Has no plan yet', when: 'Yesterday', status: 'open' },
  { id: 'r3', personId: 's3', kind: 'credits', note: 'Finishing the Q4 outreach list.', reason: '88% of monthly limit', when: 'Yesterday', status: 'open' },
  { id: 'r5', personId: ME_ID, kind: 'credits', reason: 'Reached daily limit', when: 'Oct 12', status: 'handled', outcome: 'Given credit access', seen: true },
  { id: 'r4', personId: 's4', kind: 'credits', reason: 'Reached daily limit', when: 'Oct 24', status: 'handled', outcome: 'Given credit access' },
]

export const num = (n: number) => n.toLocaleString('en-US')

/** CHF 19.90, CHF 99, CHF 1,194. */
export const chf = (n: number) =>
  `CHF ${n.toLocaleString('en-US', Number.isInteger(n) ? undefined : { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

/** Each plan is billed monthly or yearly on its own. */
export type PlanPeriods = Record<PlanId, Billing>

export const unitOf = (billing: Billing) => (billing === 'yearly' ? 'year' : 'month')

/** What some seats cost, kept apart by period: "CHF 139.30 a month + CHF 990 a year". */
export function costByPeriod(counts: Record<PlanId, number>, periods: PlanPeriods) {
  const sum = (b: Billing) => PLAN_IDS.reduce((total, id) => total + (periods[id] === b ? seatPrice(id, b) * counts[id] : 0), 0)
  return { monthly: sum('monthly'), yearly: sum('yearly') }
}

export function costLabel(counts: Record<PlanId, number>, periods: PlanPeriods, sign = '') {
  const { monthly, yearly } = costByPeriod(counts, periods)
  const part = (v: number, unit: string) => `${sign && v < 0 ? '−' : sign}${chf(Math.abs(v))} a ${unit}`
  return [monthly ? part(monthly, 'month') : '', yearly ? part(yearly, 'year') : ''].filter(Boolean).join(' + ') || chf(0)
}

export const seatPrice = (plan: PlanId, billing: Billing) => TEAM_PLANS[plan].price * (billing === 'yearly' ? YEARLY_MONTHS : 1)

/** 2026-09-18 → 18.09.2026, as the live screen shows it. */
export const shortDate = (iso: string | null) => (iso ? iso.split('-').reverse().join('.') : '–')

export const daysAgo = (iso: string) => Math.round((Date.parse(today) - Date.parse(iso)) / 86_400_000)

export const initials = (name: string) =>
  name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

export type Filters = {
  plan: PlanId | 'none' | 'any'
  status: 'any' | 'active' | 'inactive'
  joined: 'any' | '30' | '90'
  login: 'any' | '7' | '30' | 'never' | 'invited'
  request: 'any' | 'yes'
  access: 'any' | 'yes' | 'no'
}

export const noFilters: Filters = { plan: 'any', status: 'any', joined: 'any', login: 'any', request: 'any', access: 'any' }
