/**
 * Dashboards: pages Buddy builds from what your agents already know. Each is a
 * list of widgets, drawn by `DashboardView`. There is no backend, so the
 * numbers are sample data in step with the sample agents, and Buddy "builds"
 * by picking the closest template and changing it for what you asked.
 */

export type Status = 'waiting' | 'working' | 'done' | 'idle'

export type Widget =
  | { kind: 'stats'; items: { label: string; value: string; note?: string }[] }
  | { kind: 'bars'; title: string; note?: string; items: { label: string; value: number; shown?: string }[] }
  | { kind: 'trend'; title: string; note?: string; points: number[]; from: string; to: string; total?: string }
  | { kind: 'list'; title: string; note?: string; items: { title: string; meta: string; status: Status }[] }
  | { kind: 'table'; title: string; note?: string; columns: string[]; rows: string[][] }

export type Dashboard = {
  id: string
  title: string
  about: string
  /** Who the numbers come from, as Buddy says it. */
  sources: string
  widgets: Widget[]
}

export type DashboardTopic = 'Agents' | 'Sales' | 'Finance' | 'Operations'

export type Template = Dashboard & { topic: DashboardTopic }

/** Something said while building one: you asking, or Buddy answering with a version of it. */
export type BuildMessage = { id: string; from: 'you' | 'buddy'; text: string[]; /** Which version this answer made, counted from 0. */ version?: number }

/** A dashboard you kept, with how it came to be. */
export type SavedDashboard = { id: string; versions: Dashboard[]; messages: BuildMessage[]; updated: string }

const agentOverview: Template = {
  id: 't-agents',
  topic: 'Agents',
  title: 'Agent overview',
  about: 'What each agent is doing, and what waits on you.',
  sources: 'all nine agents',
  widgets: [
    {
      kind: 'stats',
      items: [
        { label: 'Needs you', value: '3', note: 'Approvals and answers' },
        { label: 'Working now', value: '2', note: 'Siera, Social media' },
        { label: 'Done today', value: '6', note: '2 not opened yet' },
        { label: 'Credits used', value: '62%', note: '6,200 of 10,000' },
      ],
    },
    {
      kind: 'list',
      title: 'Waiting on you',
      items: [
        { title: 'Approve LinkedIn, Gmail and Excel', meta: 'Scout · Prepare thoughtful outreach', status: 'waiting' },
        { title: 'Reconnect Gmail', meta: 'Invoice chaser · Follow up on overdue invoices', status: 'waiting' },
        { title: 'Approve the NDA for Acme', meta: 'Contract reviewer · NDA for Acme GmbH', status: 'waiting' },
        { title: 'Shortlist ready: 6 candidates', meta: 'Recruiter · Shortlist for the designer role', status: 'done' },
      ],
    },
    {
      kind: 'bars',
      title: 'Tasks finished this week',
      note: 'By agent',
      items: [
        { label: 'Scout', value: 14 },
        { label: 'Invoice chaser', value: 11 },
        { label: 'Siera', value: 8 },
        { label: 'Sales manager', value: 6 },
        { label: 'Recruiter', value: 4 },
      ],
    },
  ],
}

const salesPipeline: Template = {
  id: 't-sales',
  topic: 'Sales',
  title: 'Sales pipeline',
  about: 'Deals by stage, what moved this week, and the ones going quiet.',
  sources: 'Sales manager and Scout',
  widgets: [
    {
      kind: 'stats',
      items: [
        { label: 'Open deals', value: '38', note: 'Up 12% on last week' },
        { label: 'In negotiation', value: '3', note: 'Moved this week' },
        { label: 'Won this month', value: '€84k', note: '2 deals' },
        { label: 'Win rate', value: '24%', note: 'Last 90 days' },
      ],
    },
    {
      kind: 'bars',
      title: 'Deals by stage',
      items: [
        { label: 'Lead', value: 18 },
        { label: 'Qualified', value: 11 },
        { label: 'Demo', value: 6 },
        { label: 'Negotiation', value: 3 },
        { label: 'Won', value: 2 },
      ],
    },
    {
      kind: 'table',
      title: 'Quiet for 10 days',
      columns: ['Deal', 'Stage', 'Value', 'Owner'],
      rows: [
        ['Northwind Pay', 'Demo', '€22k', 'Alex'],
        ['Fintra GmbH', 'Qualified', '€15k', 'Sam'],
        ['Ledgerly', 'Lead', '€9k', 'Alex'],
        ['Payvio', 'Demo', '€31k', 'Mia'],
      ],
    },
  ],
}

const invoices: Template = {
  id: 't-invoices',
  topic: 'Finance',
  title: 'Invoices and payments',
  about: 'What is paid, what is open, and who has had a reminder.',
  sources: 'Invoice chaser',
  widgets: [
    {
      kind: 'stats',
      items: [
        { label: 'Paid in November', value: '14 of 17', note: '€48,300' },
        { label: 'Still open', value: '3', note: '€6,900' },
        { label: 'Overdue', value: '1', note: 'More than 14 days' },
        { label: 'Reminders sent', value: '12', note: 'This month' },
      ],
    },
    { kind: 'trend', title: 'Payments received', note: 'November, by day', points: [2, 4, 3, 6, 5, 8, 7, 9, 6, 11, 10, 13], from: '1 Nov', to: '30 Nov', total: '€48,300' },
    {
      kind: 'table',
      title: 'Open invoices',
      columns: ['Invoice', 'Customer', 'Amount', 'Due'],
      rows: [
        ['INV-1042', 'Acme GmbH', '€3,200', '18 days ago'],
        ['INV-1051', 'Brightline', '€2,400', 'In 3 days'],
        ['INV-1055', 'Okto Labs', '€1,300', 'In 9 days'],
      ],
    },
  ],
}

const partners: Template = {
  id: 't-partners',
  topic: 'Operations',
  title: 'Partner onboarding',
  about: 'Each new reseller partner, step by step.',
  sources: 'Siera',
  widgets: [
    {
      kind: 'stats',
      items: [
        { label: 'New partners', value: '12', note: 'Signed in October' },
        { label: 'On track', value: '9' },
        { label: 'No reply in 30 days', value: '3' },
        { label: 'Fully onboarded', value: '7' },
      ],
    },
    {
      kind: 'bars',
      title: 'Checklist progress',
      note: 'Partners done, of 12',
      items: [
        { label: 'Contract signed', value: 12 },
        { label: 'Portal access', value: 10 },
        { label: 'Training booked', value: 9 },
        { label: 'First deal registered', value: 4 },
      ],
    },
    {
      kind: 'list',
      title: 'Not replying',
      items: [
        { title: 'Helio Systems', meta: 'Last reply 34 days ago', status: 'idle' },
        { title: 'Quanta Retail', meta: 'Last reply 41 days ago', status: 'idle' },
        { title: 'Brightwave', meta: 'Siera is writing to them now', status: 'working' },
      ],
    },
  ],
}

const support: Template = {
  id: 't-support',
  topic: 'Operations',
  title: 'Support tickets',
  about: 'Tickets by type, by day, and what was escalated.',
  sources: 'Support triage',
  widgets: [
    {
      kind: 'stats',
      items: [
        { label: 'New this week', value: '64' },
        { label: 'Sorted by the agent', value: '58', note: '91%' },
        { label: 'Escalated', value: '6', note: 'To engineering' },
        { label: 'First reply', value: '4 min', note: 'Median' },
      ],
    },
    { kind: 'trend', title: 'Tickets per day', note: 'Last two weeks', points: [7, 9, 6, 11, 8, 4, 3, 10, 12, 9, 7, 8, 5, 4], from: '24 Nov', to: '7 Dec', total: '103' },
    {
      kind: 'bars',
      title: 'By type',
      items: [
        { label: 'Login problems', value: 21 },
        { label: 'Billing questions', value: 17 },
        { label: 'Feature requests', value: 14 },
        { label: 'Bugs', value: 12 },
      ],
    },
  ],
}

const usage: Template = {
  id: 't-usage',
  topic: 'Agents',
  title: 'Credits and usage',
  about: 'Where your credits go, agent by agent.',
  sources: 'your workspace plan',
  widgets: [
    {
      kind: 'stats',
      items: [
        { label: 'Credits used', value: '6,200', note: 'Of 10,000 this month' },
        { label: 'Busiest agent', value: 'Scout', note: '1,840 credits' },
        { label: 'Runs', value: '412' },
        { label: 'Days left', value: '22', note: 'Renews on 1 Jan' },
      ],
    },
    { kind: 'trend', title: 'Credits per day', note: 'This month', points: [120, 180, 160, 240, 210, 300, 260, 220, 280, 340, 310, 290], from: '1 Dec', to: '8 Dec', total: '6,200' },
    {
      kind: 'bars',
      title: 'Credits by agent',
      items: [
        { label: 'Scout', value: 1840, shown: '1,840' },
        { label: 'Invoice chaser', value: 1210, shown: '1,210' },
        { label: 'Social media', value: 980, shown: '980' },
        { label: 'Siera', value: 760, shown: '760' },
        { label: 'Others', value: 1410, shown: '1,410' },
      ],
    },
  ],
}

export const TEMPLATES: Template[] = [agentOverview, salesPipeline, invoices, usage, partners, support]

export const TOPICS: DashboardTopic[] = ['Agents', 'Sales', 'Finance', 'Operations']

/** What the empty builder offers to start from. */
export const SUGGESTIONS = ['Show what my agents are waiting on', 'Track the sales pipeline by stage', 'Overdue invoices and payments', 'Credits used by each agent']

/** How long Buddy takes to build, and what it says it is doing meanwhile. */
export const BUILD_MS = 3200
export const BUILD_STEPS = ['Reading what you asked', 'Pulling numbers from your agents', 'Laying out the dashboard']

const copy = (d: Dashboard, id: string): Dashboard => ({ ...d, id, widgets: d.widgets.map((w) => ({ ...w })) as Widget[] })
let made = 0
const newId = () => `d-${Date.now().toString(36)}-${made++}`

/** The template closest to what was asked. */
function closest(text: string): Template {
  const t = text.toLowerCase()
  if (/sales|pipeline|deal|revenue|win/.test(t)) return salesPipeline
  if (/invoice|payment|paid|overdue|finance|cash/.test(t)) return invoices
  if (/partner|onboard|reseller/.test(t)) return partners
  if (/support|ticket|customer service|help ?desk/.test(t)) return support
  if (/credit|usage|cost|spend|plan/.test(t)) return usage
  return agentOverview
}

/** A first version for a request in your own words. */
export function draft(text: string): Dashboard {
  const base = closest(text)
  return { ...copy(base, newId()), title: base.title }
}

/** A template, ready to change. */
export function fromTemplate(t: Template): Dashboard {
  return copy(t, newId())
}

/** Buddy's answer to the first build. */
export function firstWords(d: Dashboard, template?: boolean): string[] {
  return template
    ? [`I set up ${d.title} with your workspace’s numbers, from ${d.sources}.`, 'Tell me what to add, take out or change.']
    : [`Here’s a first version: ${d.title}, with numbers from ${d.sources}.`, 'Tell me what to add, take out or change, and I’ll update it.']
}

/**
 * A change you asked for, and what Buddy says about it. Understands a few kinds
 * of request; anything else is acknowledged and the dashboard kept as it is.
 */
export function revise(d: Dashboard, text: string): { next: Dashboard; said: string[] } {
  const t = text.toLowerCase()
  const next = copy(d, d.id)
  const named = text.match(/(?:call it|rename (?:it )?to|title(?: it)?)\s+["“]?([^"”]+?)["”]?\s*$/i)
  if (named) {
    next.title = named[1].trim().replace(/^./, (c) => c.toUpperCase())
    return { next, said: [`Renamed it to ${next.title}.`] }
  }
  if (/(chart|graph|trend|over time|per day|by day)/.test(t) && !next.widgets.some((w) => w.kind === 'trend')) {
    next.widgets.splice(1, 0, { kind: 'trend', title: 'Over time', note: 'Last two weeks, by day', points: [4, 6, 5, 8, 7, 3, 2, 9, 10, 8, 11, 9, 4, 3], from: '24 Nov', to: '7 Dec' })
    return { next, said: ['Added a chart of the last two weeks under the numbers.'] }
  }
  if (/(table|list every|all of them)/.test(t) && !next.widgets.some((w) => w.kind === 'table')) {
    next.widgets.push({ kind: 'table', title: 'Every agent', columns: ['Agent', 'Status', 'Last task', 'This week'], rows: [['Scout', 'Needs you', 'Prepare thoughtful outreach', '14'], ['Siera', 'Working', 'Partner onboarding checklist', '8'], ['Invoice chaser', 'Needs you', 'Overdue invoices', '11'], ['Recruiter', 'Done', 'Designer shortlist', '4']] })
    return { next, said: ['Added a table with every agent at the bottom.'] }
  }
  if (/(remove|take out|drop|delete|simpler|less)/.test(t) && next.widgets.length > 2) {
    const gone = next.widgets.pop()!
    return { next, said: [`Took out ${'title' in gone ? `“${gone.title}”` : 'the last part'} to keep it simpler.`] }
  }
  if (/(month|30 days|quarter|week)/.test(t)) {
    const span = /quarter/.test(t) ? 'this quarter' : /month|30 days/.test(t) ? 'the last 30 days' : 'this week'
    next.about = `${d.about.replace(/\s*Covers .*$/, '')} Covers ${span}.`
    return { next, said: [`Every number now covers ${span}.`] }
  }
  return { next, said: ['Noted. I’ve kept the layout and will use that from the next update of the numbers.', 'Ask for a chart, a table, a shorter version or a new name, and I’ll change it here.'] }
}

/** One dashboard kept already, so "Your dashboards" has something in it. */
export const SAVED_DASHBOARDS: SavedDashboard[] = [
  {
    id: 'saved-overview',
    updated: 'Yesterday',
    versions: [{ ...fromTemplate(agentOverview), id: 'saved-overview', title: 'Monday agent check-in' }],
    messages: [
      { id: 'm1', from: 'you', text: ['A dashboard I can check on Monday mornings: what my agents did and what waits on me.'] },
      { id: 'm2', from: 'buddy', text: ['Here’s a first version: Monday agent check-in, with numbers from all nine agents.', 'Tell me what to add, take out or change, and I’ll update it.'], version: 0 },
    ],
  },
]
