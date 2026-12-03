/**
 * What is in an agent's conversation, as a list: its tasks, the files shared in
 * it and the approvals it asked for. Each one carries the point in the
 * conversation it jumps to. The conversation's own index lists one agent's;
 * a project page lists those of every agent, for the tasks filed in it.
 */
import { INTEGRATION_REQUESTS, type ChatAgent, type Thread } from './agentChat'
import { SCOUT_TURNS, type Entry } from './timeline'
import type { Decision } from '../components/chat/ConnectionCard'

export type IndexKind = 'tasks' | 'files' | 'approvals'

export type IndexItem = {
  kind: IndexKind
  key: string
  title: string
  meta: string
  agent: ChatAgent
  /** The task it belongs to; its project is the item's project. */
  thread: Thread
  routine?: boolean
  status?: 'working' | 'done' | 'approved' | 'declined' | 'waiting'
  /** `task-<id>` or `msg-<turnId>`: where in the conversation it is. */
  target: string
  /** For a file: who shared it. */
  from?: 'you' | 'agent'
  /** When it came up in the conversation: "Today, 11:50", "Mon", "17 Nov". */
  when: string
}

/** Everything in one conversation, oldest first. */
export function indexOf(agent: ChatAgent, entries: Entry[], decisions: Record<string, Decision>, working: string[], done: string[]): IndexItem[] {
  const name = agent.name.split(' - ')[0]
  const items: IndexItem[] = []
  /** When the part of the conversation we are in took place: the last divider's. */
  let when = ''
  for (const e of entries) {
    if (e.kind === 'divider') when = e.when
    if (e.kind === 'divider' && e.first)
      items.push({
        kind: 'tasks',
        key: `task:${e.thread.id}`,
        title: e.thread.title,
        meta: e.when,
        agent,
        thread: e.thread,
        routine: e.thread.routine,
        status: working.includes(e.thread.id) ? 'working' : done.includes(e.thread.id) ? 'done' : undefined,
        target: `task-${e.thread.id}`,
        when: e.when,
      })
    if (e.kind === 'turn' && e.turn.files)
      for (const f of e.turn.files)
        items.push({ kind: 'files', key: `file:${e.turn.id}:${f}`, title: f, meta: `${e.turn.from === 'you' ? 'You' : name} · ${e.thread.title}`, agent, thread: e.thread, target: `msg-${e.turn.id}`, from: e.turn.from, when: e.turn.at ? `Today, ${e.turn.at}` : when })
    if (e.kind === 'scout')
      for (const app of INTEGRATION_REQUESTS) {
        const d = decisions[app.id] ?? 'pending'
        items.push({ kind: 'approvals', key: `approval:${app.id}`, title: `Use ${app.name}`, meta: app.does, agent, thread: e.thread, status: d === 'connected' ? 'approved' : d === 'rejected' ? 'declined' : 'waiting', target: `msg-${SCOUT_TURNS.apps}`, when })
      }
  }
  return items
}
