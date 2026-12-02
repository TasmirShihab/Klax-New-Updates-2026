/**
 * Organisation usage for the admin's Usage page: Oct 25 – 31, 2026, as read from
 * the current app.klax-ai.com/usage Organization view. Daily totals are estimated
 * from that page's chart, which printed no exact values.
 */

export const period = 'Oct 25 – Oct 31, 2026'
export const workspace = 'SELISE Management'

export const tokens = {
  total: 198249419,
  input: 28537596,
  cached: 166130709,
  cacheWrite: 2734537,
  output: 846577,
  allInput: 197402842,
  imageInput: 0,
  imageOutput: 0,
}

export const turns = 1343
export const activeDays = 7
export const modelCalls = 3640

export const daily = [
  { date: 'Oct 25', tokens: 1249419 },
  { date: 'Oct 26', tokens: 20000000 },
  { date: 'Oct 27', tokens: 27000000 },
  { date: 'Oct 28', tokens: 25000000 },
  { date: 'Oct 29', tokens: 63000000 },
  { date: 'Oct 30', tokens: 60000000 },
  { date: 'Oct 31', tokens: 2000000 },
]

export type UsageRow = { name: string; id?: string; count: number; input: number; output: number }

export const models: UsageRow[] = [
  { name: 'deepseek/deepseek-v4.1-flash', count: 701, input: 71969236, output: 167495 },
  { name: 'deepseek/deepseek-v4.1-flash-seit', count: 680, input: 67839509, output: 161470 },
  { name: 'eu.anthropic.claude-sonnet-5', count: 292, input: 15341477, output: 149059 },
  { name: 'gpt-6-luna', count: 467, input: 12915129, output: 71337 },
  { name: 'deepseek/deepseek-v4-flash-0731', count: 152, input: 10229700, output: 79938 },
  { name: 'gpt-4o-mini', count: 466, input: 7111555, output: 33172 },
  { name: 'open/qwen3-5-flash-next', count: 131, input: 5963007, output: 100799 },
]

export const agents: UsageRow[] = [
  { name: 'Buddy', count: 996, input: 53777542, output: 413666 },
  { name: 'Unnamed agent', id: '4ee44418…f782a2d8', count: 33, input: 45115926, output: 63563 },
  { name: 'Unnamed agent', id: '36c9559a…f23e759f', count: 7, input: 25349463, output: 46482 },
  { name: 'Unnamed agent', id: 'e3b53dcf…e4c4c7e0', count: 14, input: 15696157, output: 12174 },
  { name: 'Unnamed agent', id: '0ff13b79…1a382d98', count: 6, input: 10336916, output: 23596 },
  { name: 'Unnamed agent', id: 'db3a0b5d…854bcd5f', count: 14, input: 9880266, output: 44712 },
  { name: 'Report Support', count: 83, input: 7842788, output: 53110 },
  { name: 'Unnamed agent', id: '23b86508…979b7d75', count: 5, input: 6990258, output: 44997 },
  { name: 'HubSpot Demo', count: 10, input: 6439913, output: 25357 },
  { name: 'Agent Assistant', count: 36, input: 2945061, output: 12651 },
]

export const operations = [
  { name: 'Conversation', value: 182409839 },
  { name: 'Self-improvement review', value: 10432849 },
  { name: 'Incognito turn', value: 5342151 },
  { name: 'Document captioning', value: 436971 },
  { name: 'Jailbreak guard', value: 430747 },
  { name: 'Embedding', value: 56411 },
  { name: 'Model routing', value: 35002 },
  { name: 'Rerank', value: 34061 },
  { name: 'Title generation', value: 33246 },
]

export const providers = [
  { name: 'OpenAI chat', value: 1595 },
  { name: 'Azure OpenAI chat', value: 1120 },
  { name: 'Typesafe', value: 547 },
  { name: 'Anthropic Bedrock chat', value: 341 },
  { name: 'Azure', value: 30 },
  { name: 'Custom', value: 7 },
]

export const num = (n: number) => n.toLocaleString('en-US')

/** One decimal, but never a misleading 0.0% for a real, tiny share. */
export function pct(part: number, whole: number) {
  const value = (part / whole) * 100
  if (part > 0 && value < 0.1) return '<0.1%'
  return `${value.toFixed(1)}%`
}

/** The same shape as one person's usage, so the sections can show either. */
export const orgUsageData = { tokens, turns, activeDays, modelCalls, daily, models, agents, operations, providers }
