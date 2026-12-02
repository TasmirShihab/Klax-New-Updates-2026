/**
 * Sample data for the admin usage screens. There is no admin API yet; the
 * shapes here are what the screen needs, so the service can be fitted to them.
 */

export type SeatType = 'full' | 'dev' | 'collab'

/** Monthly AI credits each seat type includes. */
export const SEAT_ALLOWANCE: Record<SeatType, number> = {
  full: 3000,
  dev: 1500,
  collab: 500,
}

export const SEAT_LABEL: Record<SeatType, string> = {
  full: 'Full',
  dev: 'Dev',
  collab: 'Collab',
}

export type Member = {
  id: string
  name: string
  email: string
  seat: SeatType
  /** Credits used this cycle. */
  used: number
  /** Daily cap; null when the member has none beyond the seat allowance. */
  dailyLimit: number | null
  lastActive: string
  /** Days since last activity — drives the Inactive filter. */
  idleDays: number
}

export const org = {
  name: 'SELISE',
  cycle: 'Oct 1 – Nov 1, 2026',
  resetDate: 'Nov 1',
  daysToReset: 4,
  /** Seats bought, by type. Assigned seats are counted from `members`. */
  seatsPurchased: { full: 9, dev: 4, collab: 2 } satisfies Record<SeatType, number>,
}

export const members: Member[] = [
  { id: 'm1', name: 'Arif Rahman', email: 'arif.rahman@selise.ch', seat: 'collab', used: 500, dailyLimit: 50, lastActive: '2 hours ago', idleDays: 0 },
  { id: 'm2', name: 'Nadia Karim', email: 'nadia.karim@selise.ch', seat: 'full', used: 2790, dailyLimit: 200, lastActive: '11 hours ago', idleDays: 0 },
  { id: 'm3', name: 'Jonas Weber', email: 'jonas.weber@selise.ch', seat: 'dev', used: 1290, dailyLimit: 120, lastActive: '1 hour ago', idleDays: 0 },
  { id: 'm4', name: 'Sara Islam', email: 'sara.islam@selise.ch', seat: 'full', used: 2140, dailyLimit: 200, lastActive: '1 day ago', idleDays: 1 },
  { id: 'm5', name: 'Lukas Meier', email: 'lukas.meier@selise.ch', seat: 'full', used: 1980, dailyLimit: null, lastActive: '3 hours ago', idleDays: 0 },
  { id: 'm6', name: 'Tahmid Hasan', email: 'tahmid.hasan@selise.ch', seat: 'full', used: 1625, dailyLimit: 200, lastActive: '2 days ago', idleDays: 2 },
  { id: 'm7', name: 'Elena Rossi', email: 'elena.rossi@selise.ch', seat: 'dev', used: 940, dailyLimit: 120, lastActive: '5 hours ago', idleDays: 0 },
  { id: 'm8', name: 'Rafi Chowdhury', email: 'rafi.chowdhury@selise.ch', seat: 'full', used: 1210, dailyLimit: null, lastActive: '6 days ago', idleDays: 6 },
  { id: 'm9', name: 'Mia Keller', email: 'mia.keller@selise.ch', seat: 'full', used: 860, dailyLimit: 200, lastActive: '1 day ago', idleDays: 1 },
  { id: 'm10', name: 'Omar Siddiqui', email: 'omar.siddiqui@selise.ch', seat: 'dev', used: 385, dailyLimit: 120, lastActive: '4 days ago', idleDays: 4 },
  { id: 'm11', name: 'Anika Das', email: 'anika.das@selise.ch', seat: 'full', used: 0, dailyLimit: 200, lastActive: '19 days ago', idleDays: 19 },
]

/** Pending seat requests — the Seats & requests screen lists them. */
export const pendingRequests = 6

export type UsageState = 'ok' | 'near' | 'limit'

/** At 80% of the seat allowance a member is "near"; at 100% they are out. */
export function usageState(member: Member): UsageState {
  const ratio = member.used / SEAT_ALLOWANCE[member.seat]
  if (ratio >= 1) return 'limit'
  if (ratio >= 0.8) return 'near'
  return 'ok'
}

/** Thirty days without activity reads as a seat worth reclaiming; 14 flags it. */
export const INACTIVE_DAYS = 14

export const format = (n: number) => n.toLocaleString('en-US')
