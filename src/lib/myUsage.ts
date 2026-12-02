/**
 * Sample data for the Usage screen's Personal tab, taken from the current
 * app.klax-ai.com/usage page so the redesign can be compared like for like.
 */

export const usage = {
  workspace: 'Starter',
  seat: 'Full',
  week: 'Oct 22 – 28, 2026',
  credits: { used: 10, allowance: 1500, cycle: 'Oct 14 – Nov 14', daysToReset: 17 },
  daily: { usedPct: 0, resetsAt: 'tomorrow at 10:27 AM' },
  turns: 10,
  activeDays: 2,
  appsConnected: 0,
}

/** Tokens per day across the selected week. */
export const days: { label: string; date: string; tokens: number }[] = [
  { label: 'Wed', date: 'Oct 22', tokens: 0 },
  { label: 'Thu', date: 'Oct 23', tokens: 0 },
  { label: 'Fri', date: 'Oct 24', tokens: 0 },
  { label: 'Sat', date: 'Oct 25', tokens: 0 },
  { label: 'Sun', date: 'Oct 26', tokens: 0 },
  { label: 'Mon', date: 'Oct 27', tokens: 9488 },
  { label: 'Tue', date: 'Oct 28', tokens: 71424 },
]

export type TokenRow = { label: string; hint: string; tokens: number; avg: number }

export const tokenRows: TokenRow[] = [
  { label: 'Input', hint: 'What you and your files sent', tokens: 67921, avg: 6792 },
  { label: 'Cached input', hint: 'Context reused from earlier turns', tokens: 12288, avg: 1229 },
  { label: 'Cache write', hint: 'Context saved for reuse', tokens: 0, avg: 0 },
  { label: 'Output', hint: 'What the agents wrote back', tokens: 703, avg: 70 },
  { label: 'Image input', hint: 'Images you sent', tokens: 0, avg: 0 },
  { label: 'Image output', hint: 'Images the agents made', tokens: 0, avg: 0 },
]
