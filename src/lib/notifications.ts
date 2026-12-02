import scoutAvatar from '../assets/img/agents/scout.png'
import invoiceAvatar from '../assets/img/agents/invoice-chaser.png'
import salesAvatar from '../assets/img/agents/sales-manager.png'

/**
 * Notification fixtures for the bell panel. Agents are the main source; people,
 * usage, security and product news fill in the rest. Prototype data only — the
 * backend owns the real feed.
 */

/**
 * The backend's event types (BusinessNotificationType). Each one can arrive
 * in more than one state, so the panel does not show the type — it shows
 * what the user has to do about it. See KIND_FOR below.
 */
export type BusinessNotificationType = 'file_upload' | 'kb_processing' | 'mcp_ingest' | 'learned_skill' | 'agent_share' | 'scheduled_job' | 'agent_task'

/**
 * What the panel draws. Sorted by what the user must do:
 *   Needs you — the work is stopped until they act:     needs, failed
 *   For you   — worth a look, nothing is stuck:          finished, routine, skill, share, usage, security
 *   Quiet     — background work that went fine:          ready (no bell dot)
 *   From Klax — product news and offers:                 news, offer
 */
export type NoteKind =
  | 'needs' // an agent is waiting on the user (agent_task)
  | 'failed' // something stopped and needs a fix (any type)
  | 'finished' // an agent finished a task (agent_task)
  | 'routine' // a scheduled run finished (scheduled_job)
  | 'skill' // an agent learned a skill from the user's edits (learned_skill)
  | 'share' // someone shared an agent with the user (agent_share)
  | 'ready' // files, knowledge or an app's data finished processing (file_upload, kb_processing, mcp_ingest)
  | 'mention' // a person mentioned the user — not in this release
  | 'usage' // credits and billing
  | 'security' // sign-ins, role changes
  | 'news' // product updates
  | 'offer' // promotions

/**
 * Where each backend type lands, by outcome. Failures always go to Needs you,
 * whatever their type: a stuck upload blocks an agent as surely as a question.
 */
export const KIND_FOR: Record<BusinessNotificationType, { ok: NoteKind; waiting?: NoteKind; failed: NoteKind }> = {
  agent_task: { ok: 'finished', waiting: 'needs', failed: 'failed' },
  scheduled_job: { ok: 'routine', failed: 'failed' },
  learned_skill: { ok: 'skill', failed: 'failed' },
  agent_share: { ok: 'share', failed: 'failed' },
  file_upload: { ok: 'ready', failed: 'failed' },
  kb_processing: { ok: 'ready', failed: 'failed' },
  mcp_ingest: { ok: 'ready', failed: 'failed' },
}

/**
 * Four tabs, so people always know what a click will show:
 *   All        a one-screen overview: the latest few from each tab
 *   Needs you  everything waiting on the user, whatever it is about
 *   Agents     what agents did: tasks, routine runs, skills, shared agents
 *   Files      uploads, knowledge base and app syncs
 * What comes from Klax itself (credits, sign-ins, news, offers) has no tab: it
 * closes the All overview.
 * Anything waiting on the user lives in Needs you only, never twice. Once it
 * is resolved it moves to the tab it is about.
 */
export type NoteTab = 'all' | 'needs' | 'agents' | 'data' | 'klax'

/** The topic tabs, in order, with what the All overview calls them. */
export const TOPICS: { id: Exclude<NoteTab, 'all' | 'needs'>; label: string; title: string; /** Has a tab of its own. Without one it is listed in full in All. */ tab: boolean }[] = [
  { id: 'agents', label: 'Agents', title: 'Agent updates', tab: true },
  { id: 'data', label: 'Files & data', title: 'Files & data', tab: true },
  { id: 'klax', label: 'Klax', title: 'From Klax', tab: false },
]

const DATA_TYPES: BusinessNotificationType[] = ['file_upload', 'kb_processing', 'mcp_ingest']
const KLAX_KINDS: NoteKind[] = ['usage', 'security', 'news', 'offer']

/** Which topic tab a note belongs to: by its backend type, or Klax's own notes by kind. */
export function topicOf(n: Note): Exclude<NoteTab, 'all' | 'needs'> {
  if (KLAX_KINDS.includes(n.kind)) return 'klax'
  if (n.type && DATA_TYPES.includes(n.type)) return 'data'
  return 'agents'
}

/**
 * Kinds not in this release. Mentions arrive with the people features later;
 * their fixtures stay below so they can be switched back on by emptying this
 * list. Shared agents (agent_share) are in this release.
 */
export const HIDDEN_KINDS: NoteKind[] = ['mention']

/** Kinds that wait on the user until resolved: they fill Needs you and the bell's count. */
export const TAB_KINDS: Record<'needs', NoteKind[]> = {
  needs: ['needs', 'failed'],
}

/**
 * Background work that went as expected. It is listed, but never lights the
 * bell: an upload finishing is not worth pulling anyone out of a chat for.
 */
export const QUIET_KINDS: NoteKind[] = ['ready', 'routine']

export type Note = {
  id: string
  kind: NoteKind
  /** The backend event this came from; absent for account and product notes. */
  type?: BusinessNotificationType
  /** `agentId` ties the sender to a live agent, so a rename or new avatar shows here too. */
  from: { name: string; agentId?: string; avatar?: string; initials?: string; klax?: boolean }
  /** Follows the sender's name: "Scout <text>". */
  text: string
  body?: string
  /** The project it belongs to, shown first so work can be found by goal. */
  project?: string
  /** Chat or source, shown after the project. */
  context?: string
  /** Where clicking the note goes: a chat, or a project's page. */
  link?: { thread?: string; project?: string }
  when: 'today' | 'yesterday' | 'earlier'
  time: string
  unread: boolean
  /** Inline decision: the primary button, an optional secondary, and what each leaves behind. */
  actions?: { primary: string; secondary?: string; primaryDone: string; secondaryDone?: string }
  /** A single link-style action. */
  cta?: string
  /** Set once the inline action is taken. */
  resolved?: string
}

export const NOTES: Note[] = [
  {
    id: 'n1',
    link: { thread: 'outreach' },
    kind: 'needs',
    type: 'agent_task',
    from: { name: 'Scout', agentId: 'scout', avatar: scoutAvatar },
    text: 'needs your approval to connect LinkedIn',
    project: 'Q3 outreach',
    context: 'Prepare thoughtful outreach',
    when: 'today',
    time: '5m',
    unread: true,
    actions: { primary: 'Approve', secondary: 'Reject', primaryDone: 'Approved', secondaryDone: 'Rejected' },
  },
  {
    id: 'n2',
    link: { thread: 'overdue' },
    kind: 'failed',
    type: 'agent_task',
    from: { name: 'Invoice chaser', agentId: 'invoice', avatar: invoiceAvatar },
    text: 'paused: the Gmail connection expired',
    context: 'Follow up on overdue invoices',
    when: 'today',
    time: '22m',
    unread: true,
    actions: { primary: 'Reconnect', primaryDone: 'Reconnected' },
  },
  {
    id: 'n3',
    link: { thread: 'partners' },
    kind: 'needs',
    type: 'agent_task',
    from: { name: 'Siera', agentId: 'siera', avatar: scoutAvatar },
    text: 'has a question',
    body: 'Should I include partners who haven’t replied in the last 30 days?',
    project: 'Partner research',
    context: 'Partner onboarding checklist',
    when: 'today',
    time: '40m',
    unread: true,
    actions: { primary: 'Reply', primaryDone: 'Opened chat' },
  },
  {
    id: 'n13',
    link: { project: 'q3' },
    kind: 'failed',
    type: 'kb_processing',
    from: { name: 'Klax', klax: true },
    text: 'Couldn’t read 1 of 4 files',
    body: '“pricing-2025.pdf” is password-protected. Upload an unlocked copy and Scout will pick it up.',
    project: 'Q3 outreach',
    when: 'today',
    time: '55m',
    unread: true,
    actions: { primary: 'Replace file', primaryDone: 'File replaced' },
  },
  {
    id: 'n14',
    link: { project: 'q3' },
    kind: 'skill',
    type: 'learned_skill',
    from: { name: 'Scout', agentId: 'scout', avatar: scoutAvatar },
    text: 'learned a new skill: “Write follow-ups in your tone”',
    body: 'From your edits to 8 drafts. Scout will use it in every chat from now on.',
    project: 'Q3 outreach',
    when: 'today',
    time: '1h',
    unread: true,
    actions: { primary: 'Keep', secondary: 'Undo', primaryDone: 'Kept', secondaryDone: 'Skill removed' },
  },
  {
    id: 'n4',
    kind: 'mention',
    from: { name: 'Priya Shah', initials: 'PS' },
    text: 'mentioned you',
    body: '@Alex can you check the partner list before Friday?',
    context: 'Partner onboarding checklist',
    when: 'today',
    time: '1h',
    unread: true,
    cta: 'Open chat',
  },
  {
    id: 'n5',
    link: { thread: 'pipeline' },
    kind: 'finished',
    type: 'agent_task',
    from: { name: 'Sales manager', agentId: 'sales', avatar: salesAvatar },
    text: 'finished the weekly pipeline summary',
    context: 'Weekly pipeline review',
    when: 'today',
    time: '2h',
    unread: false,
    cta: 'View result',
  },
  {
    id: 'n15',
    link: { project: 'q3' },
    kind: 'ready',
    type: 'file_upload',
    from: { name: 'Klax', klax: true },
    text: '3 files are ready',
    body: 'Scout and Sales manager can use them in every chat in this project.',
    project: 'Q3 outreach',
    when: 'today',
    time: '2h',
    unread: true,
    cta: 'View files',
  },
  {
    id: 'n6',
    kind: 'usage',
    from: { name: 'Klax', klax: true },
    text: 'You’ve used 80% of this month’s credits',
    body: '8,000 of 10,000 credits used. Resets on 1 December.',
    when: 'today',
    time: '3h',
    unread: true,
    cta: 'View usage',
  },
  {
    id: 'n16',
    link: { thread: 'weekly-23' },
    kind: 'failed',
    type: 'scheduled_job',
    from: { name: 'Scout', agentId: 'scout', avatar: scoutAvatar },
    text: 'couldn’t run the weekly lead list',
    body: 'LinkedIn’s daily search limit was reached. Run it now, or it will try again next Monday.',
    context: 'Routine · Mondays',
    when: 'yesterday',
    time: '09:00',
    unread: false,
    actions: { primary: 'Run now', primaryDone: 'Running' },
  },
  {
    id: 'n7',
    link: { thread: 'reminders-24' },
    kind: 'routine',
    type: 'scheduled_job',
    from: { name: 'Invoice chaser', agentId: 'invoice', avatar: invoiceAvatar },
    text: 'sent 3 payment reminders',
    context: 'Routine · daily at 9:00',
    when: 'yesterday',
    time: '9:02',
    unread: false,
    cta: 'View',
  },
  {
    id: 'n17',
    kind: 'share',
    type: 'agent_share',
    from: { name: 'Priya Shah', initials: 'PS' },
    text: 'shared the agent “Contract reviewer” with you',
    body: 'Reads contracts and flags unusual terms. Works in Legal templates.',
    when: 'yesterday',
    time: '16:40',
    unread: true,
    actions: { primary: 'Add to my agents', secondary: 'Not now', primaryDone: 'Added to your agents', secondaryDone: 'Dismissed' },
  },
  {
    id: 'n8',
    kind: 'mention',
    from: { name: 'Priya Shah', initials: 'PS' },
    text: 'shared “Q4 partner list” with you',
    context: 'Shared chat',
    when: 'yesterday',
    time: '16:40',
    unread: false,
    cta: 'Open chat',
  },
  {
    id: 'n18',
    kind: 'ready',
    type: 'mcp_ingest',
    from: { name: 'Klax', klax: true },
    text: 'HubSpot finished syncing',
    body: '1,240 contacts and 310 companies are now available to your agents.',
    when: 'yesterday',
    time: '11:20',
    unread: false,
    cta: 'View',
  },
  {
    id: 'n9',
    kind: 'security',
    from: { name: 'Klax', klax: true },
    text: 'New sign-in from Chrome on macOS',
    body: 'Zurich, Switzerland. If this wasn’t you, change your password.',
    when: 'yesterday',
    time: '08:15',
    unread: false,
    cta: 'Review',
  },
  {
    id: 'n19',
    link: { project: 'partners' },
    kind: 'ready',
    type: 'kb_processing',
    from: { name: 'Klax', klax: true },
    text: 'Knowledge base updated: “Partner handbook”',
    body: '86 pages added. Siera can now answer from it.',
    project: 'Partner research',
    when: 'earlier',
    time: '14 Nov',
    unread: false,
    cta: 'View',
  },
  {
    id: 'n10',
    kind: 'news',
    from: { name: 'Klax', klax: true },
    text: 'New: Routines',
    body: 'Let agents run on a schedule — daily reports, reminders and follow-ups, without you asking each time.',
    when: 'earlier',
    time: '12 Nov',
    unread: true,
    cta: 'Try Routines',
  },
  {
    id: 'n11',
    kind: 'offer',
    from: { name: 'Klax', klax: true },
    text: '20% off Pro this month',
    body: 'More credits, more agents and priority runs for your whole team.',
    when: 'earlier',
    time: '10 Nov',
    unread: false,
    cta: 'See plans',
  },
  {
    id: 'n12',
    link: { thread: 'weekly-16' },
    kind: 'routine',
    type: 'scheduled_job',
    from: { name: 'Scout', agentId: 'scout', avatar: scoutAvatar },
    text: 'has your weekly lead list ready',
    context: 'Routine · Mondays',
    when: 'earlier',
    time: '10 Nov',
    unread: false,
    cta: 'View',
  },
]

/** How many notes each section of the All overview shows before its "See all" link. */
export const PREVIEW = 3

/** Onboarding's questions (lib/onboarding.ts), in order; the panel keeps asking until all are answered. */
export const SETUP_STEPS = ['Tell Buddy your name', 'Pick your team', 'Choose your tools']
