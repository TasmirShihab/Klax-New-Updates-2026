/**
 * Packages the admin buys and assigns per member, and the member's own meters.
 * Prices and limits are placeholders until the client confirms them.
 */

export type PlanId = 'starter' | 'business' | 'pro'

export type Plan = {
  id: PlanId
  name: string
  /** CHF per member per month. */
  price: number
  dailyCredits: number
  monthlyCredits: number
}

export const PLANS: Record<PlanId, Plan> = {
  starter: { id: 'starter', name: 'Starter', price: 49, dailyCredits: 100, monthlyCredits: 1500 },
  business: { id: 'business', name: 'Business Standard', price: 99, dailyCredits: 250, monthlyCredits: 4000 },
  pro: { id: 'pro', name: 'Pro', price: 199, dailyCredits: 600, monthlyCredits: 10000 },
}

/** Credit packs: no expiry, bought into the organisation pool. */
export const CREDIT_PACK = { price: 100, credits: 1000 }

/** Top-ups: a flat rate, CHF 1 for 100 credits, at any whole amount. */
export const CREDITS_PER_CHF = 100
export const TOP_UPS = [10, 25, 50, 100]
/** Placeholder bounds for a typed amount until the business sets them. */
export const TOP_UP_MIN = 1
export const TOP_UP_MAX = 10000

/** Coupons are 8 characters, shown as XXXX-XXXX. Sample codes for the prototype only. */
export const COUPON_LENGTH = 8
export const SAMPLE_COUPONS: Record<string, number> = { KLAX2026: 500, WELCOME1: 1000 }

export const member = {
  name: 'Alex Morgan',
  firstName: 'Alex',
  email: 'alex.morgan@selise.ch',
  org: 'SELISE',
  role: 'Member' as 'Member' | 'Admin',
  plan: 'starter' as PlanId,
  /** Who receives this member's requests. */
  admin: 'Priya Shah',
  today: { used: 72, resetsIn: '5 hr 40 min', resetsAt: 'tomorrow at 10:27 AM' },
  month: { used: 640, resetsOn: 'Nov 14', daysLeft: 16 },
  extraCredits: 0,
  /** Where this month's credits went, by agent. */
  byAgent: [
    { name: 'Buddy', credits: 284 },
    { name: 'Scout', credits: 196 },
    { name: 'Invoice chaser', credits: 102 },
    { name: 'Sales manager', credits: 58 },
  ],
}

export const formatCredits = (n: number) => n.toLocaleString('en-US')
