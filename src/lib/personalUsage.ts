/**
 * One person's usage: sample data for the same week as the organisation's, so the
 * personal page can reuse its sections. Every total adds up to its parts.
 */
import { TEAM_PLANS, type PlanId } from './team'
import type { UsageRow } from './orgUsage'

export type UsageData = {
  tokens: { total: number; input: number; cached: number; cacheWrite: number; output: number; allInput: number; imageInput: number; imageOutput: number }
  turns: number
  activeDays: number
  modelCalls: number
  daily: { date: string; tokens: number }[]
  models: UsageRow[]
  agents: UsageRow[]
  operations: { name: string; value: number }[]
  providers: { name: string; value: number }[]
}

export const personalUsage: UsageData = {
  tokens: { total: 8240318, input: 1204551, cached: 6912300, cacheWrite: 98420, output: 25047, allInput: 8215271, imageInput: 0, imageOutput: 0 },
  turns: 148,
  activeDays: 6,
  modelCalls: 391,
  daily: [
    { date: 'Oct 25', tokens: 0 },
    { date: 'Oct 26', tokens: 1100000 },
    { date: 'Oct 27', tokens: 1420000 },
    { date: 'Oct 28', tokens: 980000 },
    { date: 'Oct 29', tokens: 2310000 },
    { date: 'Oct 30', tokens: 1830318 },
    { date: 'Oct 31', tokens: 600000 },
  ],
  models: [
    { name: 'gpt-6-luna', count: 180, input: 4120000, output: 11000 },
    { name: 'eu.anthropic.claude-sonnet-5', count: 121, input: 2900000, output: 9047 },
    { name: 'deepseek/deepseek-v4.1-flash', count: 90, input: 1195271, output: 5000 },
  ],
  agents: [
    { name: 'Buddy', count: 96, input: 5015271, output: 15047 },
    { name: 'Report Support', count: 31, input: 2200000, output: 6000 },
    { name: 'Proposal Writer', count: 21, input: 1000000, output: 4000 },
  ],
  operations: [
    { name: 'Conversation', value: 7690000 },
    { name: 'Self-improvement review', value: 380000 },
    { name: 'Document captioning', value: 120318 },
    { name: 'Title generation', value: 50000 },
  ],
  providers: [
    { name: 'OpenAI chat', value: 180 },
    { name: 'Anthropic Bedrock chat', value: 121 },
    { name: 'Typesafe', value: 90 },
  ],
}

export const DAILY_RENEWS = 'tomorrow at 10:27 AM'
export const MONTHLY_RENEWS = 'Dec 1, 2026'

export type MyCredits = { today: number; month: number }

export type LimitState = 'none' | 'ok' | 'near' | 'daily' | 'monthly'

/** What this person can do right now. Monthly wins: it takes longer to come back. */
export function limitState(plan: PlanId | null, used: MyCredits): LimitState {
  if (!plan) return 'none'
  const { dailyCredits, monthlyCredits } = TEAM_PLANS[plan]
  if (used.month >= monthlyCredits) return 'monthly'
  if (used.today >= dailyCredits) return 'daily'
  if (used.today / dailyCredits >= 0.8 || used.month / monthlyCredits >= 0.8) return 'near'
  return 'ok'
}

/** A limit is only a dead end when this person can't carry on with shared credits. */
export const isBlocked = (state: LimitState, canUseCredits: boolean) => (state === 'none' || state === 'daily' || state === 'monthly') && !canUseCredits

export const REASONS: Record<LimitState, string> = {
  none: 'Has no plan yet',
  ok: 'Asked for more',
  near: 'Close to a limit',
  daily: 'Reached daily limit',
  monthly: 'Reached monthly limit',
}

/** The states a reviewer can jump between on the personal Usage page. */
export type PreviewKey = 'normal' | 'near' | 'daily' | 'monthly' | 'shared' | 'empty' | 'none' | 'pending' | 'upgraded' | 'credits' | 'declined'

export const PREVIEWS: { id: PreviewKey; label: string }[] = [
  { id: 'normal', label: 'On a plan, usage normal' },
  { id: 'near', label: 'Close to a limit' },
  { id: 'daily', label: 'Out of daily credits' },
  { id: 'monthly', label: 'Out of monthly credits' },
  { id: 'shared', label: 'Plan used up, using shared credits' },
  { id: 'empty', label: 'Shared credits ran out' },
  { id: 'none', label: 'No plan yet' },
  { id: 'pending', label: 'Request sent, waiting' },
  { id: 'upgraded', label: 'Admin upgraded the plan' },
  { id: 'credits', label: 'Admin gave credit access' },
  { id: 'declined', label: 'Admin declined' },
]
