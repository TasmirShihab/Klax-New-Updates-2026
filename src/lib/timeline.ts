/**
 * One continuous conversation per agent. An agent's chats are no longer kept
 * apart: each one is a task inside a single thread, and the thread is built
 * here from all of them. Sample turns come first, in the order the chats
 * started. Everything said since the page opened follows, in the order it was
 * said. `cut` holds turns deleted with "Delete from here down". A divider marks the point where the talk moves to another task, so a
 * task can be jumped to from anywhere: the sidebar, search, notifications,
 * a project's page or the conversation's own index.
 */
import { BUDDY_THREADS, CHAT_AGENTS, DEFAULT_THREAD, type ChatAgent, type Thread } from './agentChat'
import { CONVERSATIONS, type Turn } from './conversations'
import { SETUP_THREAD } from './onboarding'

/** A turn once it has an id. */
export type Said = Turn & { id: string }

export type Entry =
  /** Where the talk moves to a task. `first` is where the task starts, which is where a jump lands. */
  | { kind: 'divider'; key: string; thread: Thread; first: boolean; when: string }
  | { kind: 'turn'; key: string; thread: Thread; turn: Said }
  /** Scout's introduction and its three app requests, drawn in full by the page. */
  | { kind: 'scout'; key: string; thread: Thread }
  /** Buddy's onboarding questions, drawn by the page. */
  | { kind: 'setup'; key: string; thread: Thread }

/** Ids of the turns the page draws itself, so they can be quoted and reacted to like any other. */
export const SCOUT_TURNS = { intro: `${DEFAULT_THREAD}:intro`, you: `${DEFAULT_THREAD}:you`, apps: `${DEFAULT_THREAD}:apps` }

/** Where each sample chat sits in its agent's conversation: oldest first. Set once, so a chat that gets a new message keeps its place. */
const ORIGIN = new Map<string, { rank: number; at?: string }>()
for (const agent of [BUDDY_THREADS, ...CHAT_AGENTS]) agent.threads.forEach((t, i) => ORIGIN.set(t.id, { rank: (t.age ?? 0) * 100 + i, at: t.at }))

/** "11:50" is today; "Mon" or "17 Nov" says itself. */
export const whenLabel = (at?: string) => (!at ? 'Today' : /^\d{1,2}:\d{2}$/.test(at) ? `Today, ${at}` : at)

/** The time now, as the conversation shows it. */
export const clock = () => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })

/**
 * The agent's whole conversation. `sent` is what has been said in each of its
 * chats since the page opened; `setup` puts Buddy's onboarding where its
 * welcome chat is.
 */
export function timeline(agent: ChatAgent, sent: Record<string, Turn[]>, setup: boolean, cut: string[] = []): Entry[] {
  const byId = new Map(agent.threads.map((t) => [t.id, t]))
  const body: Exclude<Entry, { kind: 'divider' }>[] = []

  /* The sample chats, oldest first. */
  const samples = agent.threads.filter((t) => ORIGIN.has(t.id)).sort((a, b) => ORIGIN.get(b.id)!.rank - ORIGIN.get(a.id)!.rank)
  for (const thread of samples) {
    if (thread.id === DEFAULT_THREAD && agent.id === 'scout') {
      if (Object.values(SCOUT_TURNS).some((id) => !cut.includes(id))) body.push({ kind: 'scout', key: 'scout', thread })
    }
    else if (thread.id === SETUP_THREAD && setup) body.push({ kind: 'setup', key: 'setup', thread })
    else (CONVERSATIONS[thread.id] ?? []).forEach((turn, i) => !cut.includes(`${thread.id}:${i}`) && body.push({ kind: 'turn', key: `${thread.id}:${i}`, thread, turn: { ...turn, id: `${thread.id}:${i}` } }))
  }

  /* Then everything said since, in the order it was said. */
  const live = agent.threads
    .flatMap((thread) => (sent[thread.id] ?? []).map((turn) => ({ thread, turn })))
    .sort((a, b) => (a.turn.seq ?? 0) - (b.turn.seq ?? 0))
  for (const { thread, turn } of live) if (!cut.includes(turn.id!)) body.push({ kind: 'turn', key: turn.id!, thread, turn: turn as Said })

  /* A divider wherever the task changes. */
  const out: Entry[] = []
  const seen = new Set<string>()
  let last = ''
  for (const entry of body) {
    const id = entry.thread.id
    if (id !== last && byId.has(id)) {
      const first = !seen.has(id)
      const when = entry.kind === 'turn' && entry.turn.at ? `Today, ${entry.turn.at}` : whenLabel(ORIGIN.get(id)?.at ?? entry.thread.at)
      out.push({ kind: 'divider', key: `divider:${entry.key}`, thread: entry.thread, first, when })
      seen.add(id)
    }
    last = id
    out.push(entry)
  }
  return out
}

/** The task the conversation is on now: the one its last entry belongs to. */
export const liveTask = (entries: Entry[], agent: ChatAgent): string | undefined => entries[entries.length - 1]?.thread.id ?? agent.threads[0]?.id

/** What one turn says, in a line, for a quote. */
export const gist = (turn: Turn) => [...turn.text, ...(turn.list ?? []), turn.close ?? ''].filter(Boolean).join(' ')
