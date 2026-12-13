/**
 * The agent chat screen (Figma 9012:205588, "View by Agents — Agent list in
 * chat"). UI fixtures, not product content: there is no backend, so the
 * sidebar's threads and Scout's conversation are the design's own copy, kept
 * here so the components stay free of it.
 */
import scoutAvatar from '../assets/img/agents/scout.png'
import invoiceAvatar from '../assets/img/agents/invoice-chaser.png'
import salesAvatar from '../assets/img/agents/sales-manager.png'
import linkedinLogo from '../assets/img/brands/linkedin.svg'
import gmailLogo from '../assets/img/brands/gmail.png'
import excelLogo from '../assets/img/brands/excel.png'
import { initialModels } from './models'
import { avatarSrc, type AvatarLook } from './agentAvatars'

/**
 * A chat. `project` files it under one of its agent's projects; without it the
 * chat sits loose under the agent. `age` is days since its last message (0 is
 * today) and drives every "most recent first" order; `at` is how that time is
 * shown. `routine` marks chats a scheduled routine started on its own.
 */
export type Thread = { id: string; title: string; project?: string; age?: number; at?: string; preview?: string; routine?: boolean; /** Never listed anywhere, and gone once you leave it. */ incognito?: boolean; /** The agent is waiting for your approval or answer here; what you say next settles it. */ waiting?: boolean }

/**
 * A workspace project. Anyone can create one; any number of agents can be
 * assigned to it. It carries context — a brief and files — that every chat
 * filed in it hands to its agent.
 */
export type Project = { id: string; name: string; brief?: string; files?: number; /** The files by name; `files` is how many. */ fileNames?: string[]; skills?: string[] }

/** Work an agent starts on its own. `day` is for weekly (Mon…Sun) and monthly (1…28) runs. */
export type Routine = { id: string; name: string; every: 'Daily' | 'Weekdays' | 'Weekly' | 'Monthly'; day?: string; time: string; on: boolean }

/** Something an agent knows how to do. `learned` ones came from the user's own edits. */
export type Skill = { id: string; name: string; about: string; on: boolean; learned?: boolean }

export type ChatAgent = {
  id: string
  name: string
  /** Undefined for Buddy, who is drawn as itself rather than as an image. */
  avatar?: string
  threads: Thread[]
  /** Ids of the workspace projects assigned to this agent. Buddy has none. */
  projects?: string[]
  /** Which avatar is chosen, when it came from the picker. */
  look?: AvatarLook
  /** The rest is edited in the agent's side panel. */
  about?: string
  instructions?: string
  model?: string
  visibility?: 'Only me' | 'Workspace'
  /**
   * 'view': shared with you to look at only, so its settings show a View only
   * tag. Unset: you can edit it, and no tag shows. Sample data for now; the
   * real access comes with sharing.
   */
  access?: 'view'
  routines?: Routine[]
  skills?: Skill[]
  /** Files it reads in every chat, and whether it does. */
  knowledge?: { on: boolean; files: string[] }
  /** Ids from the action library; unset means the ones every agent starts with. */
  actions?: string[]
  /** What it reports doing while it works, shown one at a time in the list. */
  steps?: string[]
}

/** For an agent that reports no steps of its own. */
export const DEFAULT_STEPS = ['Thinking', 'Working on it', 'Writing a reply']

/** Skills any agent can be given. */
export const SKILL_LIBRARY: Omit<Skill, 'on'>[] = [
  { id: 'research', name: 'Company research', about: 'Find and rank companies against your criteria' },
  { id: 'outreach', name: 'Personalised outreach', about: 'Draft emails and messages for one person at a time' },
  { id: 'summarise', name: 'Summarise documents', about: 'Turn long files into a short brief with sources' },
  { id: 'extract', name: 'Extract data', about: 'Pull names, dates and amounts out of files' },
  { id: 'translate', name: 'Translate', about: 'Translate between English, German and French' },
  { id: 'reminders', name: 'Payment reminders', about: 'Write polite follow-ups for unpaid invoices' },
  { id: 'reports', name: 'Weekly reports', about: 'Summarise the week from your connected apps' },
]
const skill = (id: string): Skill => ({ ...SKILL_LIBRARY.find((s) => s.id === id)!, on: true })

export const WORKSPACE_PROJECTS: Project[] = [
  { id: 'q3', name: 'Q3 outreach', brief: 'Book 40 discovery calls with DACH fintechs by the end of Q3.', files: 4, fileNames: ['ICP definition.pdf', 'DACH fintech list.xlsx', 'Email tone guide.docx', 'Pricing one-pager.pdf'], skills: ['Write follow-ups in your tone'] },
  { id: 'p001', name: 'Project 001', brief: 'Enrich website visitors and flag accounts worth a call.', files: 1, fileNames: ['Website visitors.csv'] },
  { id: 'partners', name: 'Partner research', brief: 'Onboard the 12 new reseller partners signed in October.', files: 3, fileNames: ['Partner agreement.pdf', 'Onboarding steps.docx', 'Partner contacts.xlsx'] },
  { id: 'p230', name: 'Project 230' },
  { id: 'teamwork', name: 'TeamWork 001' },
]

export const BUDDY_THREADS: ChatAgent = {
  id: 'buddy',
  name: 'Buddy',
  about: 'Your super agent: answers questions and creates other agents for you.',
  instructions: 'Keep it short and friendly. Suggest an agent when a task comes up more than once, and ask before creating anything.',
  visibility: 'Only me',
  steps: ['Thinking it through', 'Looking at your agents', 'Writing a reply'],
  skills: [skill('summarise'), skill('translate')],
  threads: [
    { id: 'welcome', title: 'Onboarding & Welcome', age: 0, at: '08:30', preview: 'Welcome to Klax! Let’s set up your first agent together.' },
    { id: 'outreach-idea', title: 'Outreach assistant created that could benefit from', age: 2, at: 'Mon', preview: 'I created Scout for you. It could benefit from LinkedIn and Gmail access.' },
  ],
}

export const CHAT_AGENTS: ChatAgent[] = [
  {
    id: 'scout',
    steps: ['Reading the project brief', 'Searching companies', 'Ranking prospects', 'Drafting outreach'],
    look: { shape: 'scout', color: 'violet' },
    about: 'Finds promising companies and prepares outreach for your review.',
    instructions: 'Look for companies that match the offer. Rank them, say why each one fits, and never send a message without approval.',
    visibility: 'Workspace',
    routines: [{ id: 'r-leads', name: 'Weekly lead list', every: 'Weekly', day: 'Mon', time: '09:00', on: true }],
    skills: [{ id: 'tone', name: 'Write follow-ups in your tone', about: 'From your edits to 8 drafts', on: true, learned: true }, skill('research'), skill('outreach')],
    name: 'Scout',
    avatar: scoutAvatar,
    projects: ['q3', 'p001'],
    threads: [
      { id: 'outreach', title: 'Prepare thoughtful outreach', project: 'q3', age: 0, at: '11:50', preview: 'Approve each one below. Scout can still work without any of them, just with less to go on.' },
      { id: 'general', title: 'General assistance needed', age: 0, at: '09:12', preview: 'Sure — what would you like help with today?' },
      { id: 'leads', title: 'Fintech leads in Berlin', project: 'q3', age: 1, at: 'Yesterday', preview: '24 companies found. Top 5 ranked by funding stage and hiring signals.' },
      { id: 'weekly-23', title: 'Weekly lead list · 23 Nov', routine: true, age: 2, at: 'Mon', preview: 'Routine run: 12 new leads added to the prospect sheet.' },
      { id: 'nordic', title: 'Follow-up drafts for Nordic SaaS', project: 'q3', age: 3, at: 'Sun', preview: 'Drafted 8 follow-ups. Two prospects replied asking about pricing.' },
      { id: 'enrich', title: 'Website visitor enrichment', project: 'p001', age: 4, at: 'Sat', preview: 'Matched 31 visitors to companies; 6 fit your ideal customer profile.' },
      { id: 'competitors', title: 'Competitor list for payments', project: 'q3', age: 8, at: '17 Nov', preview: 'Stripe, Adyen and Mollie lead on pricing transparency.' },
      { id: 'weekly-16', title: 'Weekly lead list · 16 Nov', routine: true, age: 9, at: '16 Nov', preview: 'Routine run: 9 new leads added to the prospect sheet.' },
      { id: 'events', title: 'Event attendee research', project: 'q3', age: 12, at: '13 Nov', preview: 'Money20/20 attendee list cross-checked against your target accounts.' },
      { id: 'kickoff', title: 'Q3 kickoff brief', project: 'q3', age: 21, at: '4 Nov', preview: 'Goal: 40 discovery calls with fintechs in DACH by the end of Q3.' },
      { id: 'pricing-pdf', title: 'Summarise the pricing PDF', age: 30, at: '26 Oct', preview: 'Three tiers; the enterprise tier adds SSO and an account manager.' },
    ],
  },
  {
    id: 'siera',
    access: 'view',
    steps: ['Checking partner replies', 'Updating the checklist', 'Writing to partners'],
    look: { shape: 'scout', color: 'violet' },
    about: 'Guides new reseller partners through onboarding.',
    visibility: 'Workspace',
    skills: [skill('summarise')],
    name: 'Siera - who is managing partner onboarding',
    avatar: scoutAvatar,
    projects: ['partners'],
    threads: [
      { id: 'partners', title: 'Partner onboarding checklist', project: 'partners', age: 0, at: '10:05', preview: 'Should I include partners who haven’t replied in the last 30 days?' },
      { id: 'partner-email', title: 'Partner welcome email', project: 'partners', age: 2, at: 'Mon', preview: 'Two versions drafted: a short note and a full onboarding pack.' },
    ],
  },
  {
    id: 'invoice',
    access: 'view',
    steps: ['Looking up open invoices', 'Writing reminders', 'Checking payments'],
    look: { shape: 'ninja', color: 'green' },
    about: 'Follows up on unpaid invoices until they are settled.',
    visibility: 'Only me',
    routines: [{ id: 'r-remind', name: 'Daily payment reminders', every: 'Daily', time: '09:00', on: true }],
    skills: [skill('reminders'), skill('extract')],
    name: 'Invoice chaser',
    avatar: invoiceAvatar,
    threads: [
      { id: 'november', title: 'Check November payments', age: 0, at: '11:20', preview: 'I’m going through the November invoices now.' },
      { id: 'overdue', title: 'Follow up on overdue invoices', age: 0, at: '09:40', preview: 'Paused: the Gmail connection expired. Reconnect it so I can carry on?', waiting: true },
      { id: 'reminders-24', title: 'Daily payment reminders · 24 Nov', routine: true, age: 1, at: 'Yesterday', preview: 'Routine run: 3 payment reminders sent.' },
    ],
  },
  {
    id: 'sales',
    access: 'view',
    steps: ['Reading the pipeline', 'Comparing with last week', 'Writing the summary'],
    look: { shape: 'pilot', color: 'sky' },
    about: 'Keeps the pipeline up to date and reports on it.',
    visibility: 'Workspace',
    routines: [{ id: 'r-pipe', name: 'Weekly pipeline summary', every: 'Weekly', day: 'Fri', time: '16:00', on: true }],
    skills: [skill('reports')],
    name: 'Sales manager',
    avatar: salesAvatar,
    projects: ['q3'],
    threads: [
      { id: 'pipeline', title: 'Weekly pipeline review', age: 1, at: 'Yesterday', preview: 'Pipeline is up 12% week on week; 3 deals moved to negotiation.' },
      { id: 'q3-sequence', title: 'Q3 follow-up sequence', project: 'q3', age: 5, at: 'Fri', preview: 'A four-step sequence for prospects Scout found in Berlin.' },
    ],
  },
  /* Sample agents, one or two in each state the list orders by: waiting for
     you, working, finished and not yet opened, and idle. */
  {
    id: 'contracts',
    access: 'view',
    look: { shape: 'shield', color: 'teal' },
    avatar: avatarSrc({ shape: 'shield', color: 'teal' }),
    about: 'Reviews contracts and NDAs before they go out.',
    visibility: 'Only me',
    skills: [skill('summarise'), skill('extract')],
    name: 'Contract reviewer',
    threads: [
      { id: 'nda-acme', title: 'NDA for Acme GmbH', age: 0, at: '10:40', preview: 'The NDA for Acme is ready. Approve it and I’ll send it to their legal team.', waiting: true },
      { id: 'msa-review', title: 'Review the reseller MSA', project: 'partners', age: 6, at: 'Thu', preview: 'Two clauses differ from your standard terms; both are marked.' },
    ],
  },
  {
    id: 'social',
    access: 'view',
    steps: ['Reading the case study', 'Drafting posts', 'Checking your tone'],
    look: { shape: 'bulb', color: 'amber' },
    avatar: avatarSrc({ shape: 'bulb', color: 'amber' }),
    about: 'Plans and drafts posts for LinkedIn.',
    visibility: 'Workspace',
    routines: [{ id: 'r-posts', name: 'Weekly post plan', every: 'Weekly', day: 'Mon', time: '08:00', on: true }],
    name: 'Social media',
    threads: [{ id: 'linkedin-posts', title: 'LinkedIn posts for next week', age: 0, at: '11:05', preview: 'Drafting five posts from the Q3 case study.' }],
  },
  {
    id: 'recruiter',
    access: 'view',
    look: { shape: 'sprout', color: 'coral' },
    avatar: avatarSrc({ shape: 'sprout', color: 'coral' }),
    about: 'Screens applicants and keeps the shortlist up to date.',
    visibility: 'Only me',
    skills: [skill('summarise')],
    name: 'Recruiter',
    threads: [
      { id: 'shortlist', title: 'Shortlist for the designer role', age: 0, at: '08:55', preview: 'Shortlist ready: 6 candidates, ranked by portfolio fit.' },
      { id: 'job-post', title: 'Job post for a product designer', age: 4, at: 'Sat', preview: 'Posted on LinkedIn and the careers page.' },
    ],
  },
  {
    id: 'notes',
    access: 'view',
    look: { shape: 'cloud', color: 'plum' },
    avatar: avatarSrc({ shape: 'cloud', color: 'plum' }),
    about: 'Writes up meetings and sends the action items.',
    visibility: 'Workspace',
    skills: [skill('summarise')],
    name: 'Meeting notes',
    threads: [{ id: 'standup', title: 'Monday stand-up notes', age: 2, at: 'Mon', preview: 'Notes and 4 action items sent to the team.' }],
  },
  {
    id: 'support',
    access: 'view',
    look: { shape: 'gear', color: 'indigo' },
    avatar: avatarSrc({ shape: 'gear', color: 'indigo' }),
    about: 'Sorts incoming support tickets and escalates the urgent ones.',
    visibility: 'Workspace',
    name: 'Support triage',
    threads: [{ id: 'weekend-tickets', title: 'Tickets from the weekend', age: 3, at: 'Sun', preview: '14 tickets sorted; 2 escalated to engineering.' }],
  },
]

/** Who a project opens with: the agent that last worked in it, or any it is assigned to; Buddy when nobody has it yet. */
export function projectLead(agents: ChatAgent[], projectId: string): ChatAgent {
  const last = agents.flatMap((agent) => agent.threads.filter((t) => t.project === projectId).map((thread) => ({ agent, thread }))).sort((a, b) => byRecent(a.thread, b.thread))[0]
  const inIt = agents.filter((a) => a.projects?.includes(projectId))
  return (last && (!inIt.length || inIt.includes(last.agent)) ? last.agent : inIt[0]) ?? agents[0]
}

/** When something last happened in any of these chats, e.g. "Updated today". */
export function updatedLabel(threads: Thread[]) {
  const last = [...threads].sort(byRecent)[0]
  if (!last) return ''
  return `Updated ${!last.age ? 'today' : last.age === 1 ? 'yesterday' : last.at}`
}

/** Most recent first. */
export const byRecent = (a: Thread, b: Thread) => (a.age ?? 0) - (b.age ?? 0)

/** The thread the design opens on. */
export const DEFAULT_THREAD = 'outreach'

/** A run of text where some words are set in the medium weight. */
export type Rich = (string | { strong: string })[]

export type IntegrationRequest = {
  id: string
  name: string
  does: string
  logo: string
  /** Drawn on a white tile with a hairline, as the bitmap logos are in Figma. */
  tiled?: boolean
  /** Provider terms the user is agreeing to; only LinkedIn publishes any here. */
  terms?: { lead: string; body: Rich; links: { label: string; href: string }[] }
}

export const SCOUT_INTRO: Rich[] = [
  ['Hi this is ', { strong: 'Scout.' }, ' My job is to discover promising companies, identify the strongest opportunities, and prepare thoughtful outreach.'],
  [
    { strong: 'Scout’s role:' },
    ' ',
    { strong: 'Find relevant companies' },
    ' → ',
    { strong: 'research their needs' },
    ' → ',
    { strong: 'prioritize prospects' },
    ' → ',
    { strong: 'draft personalized emails and messages for your review.' },
  ],
  ['To start, share:'],
]

export const SCOUT_ASKS: Rich[] = [
  [{ strong: 'Your offer:' }, ' Company name or website, what you sell, and the problem it solves.'],
  [{ strong: 'Your ideal customers:' }, ' Industries, locations, company sizes, and buyer roles—or ask Scout to suggest these based on your offer.'],
  [{ strong: 'Your outreach goal:' }, ' Get replies, book discovery calls, or schedule demos. Include any verified customer results Scout can reference.'],
]

export const SCOUT_CLOSE: Rich[] = [
  ['I’ll use those details to produce a ranked prospect list with sources and personalized outreach drafts.'],
  [
    'To do that, I will need your permission to use three apps: ',
    { strong: 'LinkedIn' },
    ' to find and message prospects, ',
    { strong: 'Gmail' },
    ' to send and follow up, and ',
    { strong: 'Excel' },
    ' to keep the prospect list. Shall I connect them?',
  ],
]

export const USER_REPLY = 'Yes proceed with that'

export const APPROVAL_LEAD = 'Approve each one below. Scout can still work without any of them, just with less to go on.'

const LINKEDIN_TERMS = 'https://www.linkedin.com/legal/l/api-terms-of-use'

export const INTEGRATION_REQUESTS: IntegrationRequest[] = [
  {
    id: 'linkedin',
    name: 'LinkedIn',
    does: 'Search people and companies, and send messages on LinkedIn',
    logo: linkedinLogo,
    terms: {
      lead: 'We need your permission to read and interact with LinkedIn:',
      body: ['The use of information received from LinkedIn APIs will adhere to the ', { strong: 'LinkedIn API Terms of Use' }, ', including the ', { strong: 'Restricted Uses' }, '.'],
      links: [
        { label: 'LinkedIn API Terms of Use', href: LINKEDIN_TERMS },
        { label: 'Restricted Uses', href: LINKEDIN_TERMS },
      ],
    },
  },
  { id: 'gmail', name: 'Gmail', does: 'Read and send email from your Gmail account', logo: gmailLogo, tiled: true },
  { id: 'excel', name: 'Excel', does: 'Read and update your spreadsheets in Excel', logo: excelLogo, tiled: true },
]

/** Time stamp shown in a reply's details. */
export const REPLY_TIME = '11:50'

/** The composer's model choices: Auto first, then every active chat model. */
export const CHAT_MODELS = ['Auto', ...initialModels.filter((m) => m.chat && m.active).map((m) => m.name)]

