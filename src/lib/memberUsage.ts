/**
 * Each person's usage, for Teams · Usage: sample data for the same week as the
 * organisation's. Tokens, turns and model calls add up to the Usage page's totals,
 * so the two pages never disagree. Daily and per-model splits are derived.
 */
import { daily as orgDaily, type UsageRow } from './orgUsage'
import { MONTHLY_RENEWS, limitState, personalUsage, type LimitState, type MyCredits, type UsageData } from './personalUsage'
import { ME_ID, TEAM_PLANS, num, shortDate, type Person } from './team'

export type MemberUsage = Pick<UsageData, 'tokens' | 'turns' | 'activeDays' | 'modelCalls' | 'daily' | 'models' | 'agents'>

type Seed = { total: number; turns: number; modelCalls: number; activeDays: number; today: number; month: number }

const SEEDS: Record<string, Seed> = {
  a4: { total: 62480000, turns: 342, modelCalls: 930, activeDays: 7, today: 190, month: 3720 },
  s2: { total: 44120000, turns: 286, modelCalls: 777, activeDays: 7, today: 120, month: 2640 },
  a2: { total: 31760000, turns: 214, modelCalls: 582, activeDays: 6, today: 60, month: 1480 },
  a6: { total: 21340000, turns: 131, modelCalls: 356, activeDays: 6, today: 100, month: 1180 },
  s3: { total: 12690000, turns: 78, modelCalls: 212, activeDays: 5, today: 38, month: 1320 },
  s5: { total: 7905000, turns: 62, modelCalls: 168, activeDays: 4, today: 0, month: 0 },
  s6: { total: 5330000, turns: 44, modelCalls: 119, activeDays: 5, today: 18, month: 410 },
  s8: { total: 3210000, turns: 27, modelCalls: 73, activeDays: 3, today: 9, month: 240 },
  s4: { total: 1174101, turns: 11, modelCalls: 32, activeDays: 2, today: 4, month: 120 },
}

/** Whole parts of a total, in proportion. Rounding lands on the largest part. */
function split(total: number, weights: number[]) {
  const sum = weights.reduce((a, b) => a + b, 0) || 1
  const parts = weights.map((w) => Math.floor((total * w) / sum))
  parts[weights.indexOf(Math.max(...weights))] += total - parts.reduce((a, b) => a + b, 0)
  return parts
}

const MODELS = ['gpt-6-luna', 'eu.anthropic.claude-sonnet-5', 'deepseek/deepseek-v4.1-flash', 'gpt-4o-mini']
const AGENTS = ['Buddy', 'Report Support', 'HubSpot Demo']

function rows(names: string[], weights: number[], count: number, allInput: number, output: number): UsageRow[] {
  const counts = split(count, weights)
  const inputs = split(allInput, weights)
  const outputs = split(output, weights)
  return names.map((name, i) => ({ name, count: counts[i], input: inputs[i], output: outputs[i] }))
}

function build(seed: Seed, index: number): MemberUsage {
  const { total, turns, modelCalls, activeDays } = seed
  const output = Math.round(total * 0.00427)
  const input = Math.round(total * 0.1439)
  const cacheWrite = Math.round(total * 0.0138)
  const allInput = total - output

  /* The organisation's week, varied per person, with their quietest days at zero. */
  const shape = orgDaily.map((d, i) => d.tokens * (1 + 0.5 * Math.sin((index + 1) * (i + 1))))
  const quiet = [...shape].sort((a, b) => a - b)[6 - activeDays] ?? -1
  const days = split(total, shape.map((w) => (w <= quiet ? 0 : w)))
  const models = [0, 1, 2].map((i) => MODELS[(index + i) % MODELS.length])

  return {
    tokens: { total, input, cached: total - input - cacheWrite - output, cacheWrite, output, allInput, imageInput: 0, imageOutput: 0 },
    turns,
    activeDays,
    modelCalls,
    daily: orgDaily.map((d, i) => ({ date: d.date, tokens: days[i] })),
    models: rows(models, [55, 30, 15], modelCalls, allInput, output),
    agents: rows(AGENTS, [70, 20, 10], turns, allInput, output),
  }
}

const NO_SEED: Seed = { total: 0, turns: 0, modelCalls: 0, activeDays: 0, today: 0, month: 0 }

export function usageOf(id: string): MemberUsage {
  if (id === ME_ID) return personalUsage
  return build(SEEDS[id] ?? NO_SEED, Object.keys(SEEDS).indexOf(id))
}

/** The People list on the Usage page, from the same numbers as Teams · Usage. */
export const usageRows = (people: Person[]): UsageRow[] =>
  people.map((p) => ({ p, u: usageOf(p.id) })).filter(({ u }) => u.tokens.total > 0).map(({ p, u }) => ({ name: p.name, count: u.turns, input: u.tokens.allInput, output: u.tokens.output }))

export type Tone = 'alert' | 'caution' | 'neutral'

/** What this person's usage suggests the admin should do, if anything. */
export type Signal = { tag: string; tone: Tone; title: string; body: string }

export type MemberStats = { credits: MyCredits; tokens: number; turns: number; state: LimitState; signal: Signal | null }

function signalFor(p: Person, used: MyCredits, tokens: number, state: LimitState): Signal | null {
  if (!p.active) return null
  const plan = p.plan ? TEAM_PLANS[p.plan] : null
  if (!plan) {
    if (!p.creditAccess || !p.creditsUsed) return null
    return { tag: 'Shared credits only', tone: 'neutral', title: 'Using shared credits only', body: `They have no plan and have used ${num(p.creditsUsed)} shared credits. A plan would give them their own daily and monthly credits.` }
  }
  if (state === 'daily' || state === 'monthly') {
    const when = state === 'daily' ? 'tomorrow' : `on ${MONTHLY_RENEWS}`
    if (p.creditAccess) return { tag: 'On shared credits', tone: 'caution', title: 'Their plan ran out, so they are using shared credits', body: `Their plan renews ${when}. If this keeps happening, a bigger plan may cost less than shared credits.` }
    return { tag: state === 'daily' ? 'At daily limit' : 'At monthly limit', tone: 'alert', title: state === 'daily' ? "They've used today's credits" : "They've used this month's credits", body: `They can't continue until ${when}. Upgrade their plan or switch on credit access so their work isn't interrupted.` }
  }
  if (state === 'near') {
    const share = Math.max(used.today / plan.dailyCredits, used.month / plan.monthlyCredits)
    return { tag: 'Near limit', tone: 'caution', title: `They've used ${Math.round(share * 100)}% of a limit`, body: p.creditAccess ? 'They move to shared credits when it runs out. Upgrade their plan if this is normal for them.' : "They'll stop when it runs out. Upgrade their plan or switch on credit access to avoid that." }
  }
  if (tokens === 0) return { tag: 'Seat unused', tone: 'neutral', title: 'This seat is not being used', body: `No use this week. Last login ${shortDate(p.lastLogin)}. Remove their plan to free the ${plan.name} seat for someone else.` }
  if (p.plan !== 'starter' && used.month / plan.monthlyCredits < 0.1) return { tag: 'Plan underused', tone: 'neutral', title: 'Their plan looks bigger than they need', body: `They've used ${Math.round((used.month / plan.monthlyCredits) * 100)}% of ${plan.name} this month. ${TEAM_PLANS.starter.name} would cover it and free this seat.` }
  return null
}

/** `mine` is the signed-in person's live credits, which the rest of Settings also shows. */
export function statsOf(p: Person, mine: MyCredits): MemberStats {
  const seed = SEEDS[p.id] ?? NO_SEED
  const credits = p.id === ME_ID ? mine : { today: seed.today, month: seed.month }
  const usage = usageOf(p.id)
  const state = limitState(p.plan, credits)
  return { credits, tokens: usage.tokens.total, turns: usage.turns, state, signal: signalFor(p, credits, usage.tokens.total, state) }
}
