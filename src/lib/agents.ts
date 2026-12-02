import type { MessageKey } from '../i18n'

/**
 * Who the composer is addressing.
 *
 * The product philosophy: the box always names its recipient. By default that
 * is Buddy, the superagent you can just talk to; change it and the same box
 * addresses a specific agent instead. One input, one visible recipient — never
 * a mode the user has to infer.
 */
export type Agent = {
  id: string
  /** Buddy is drawn, not avatared: it is a character, not a saved config. */
  kind: 'buddy' | 'agent'
  /** Display name. Buddy's is translated; user agents keep their own name. */
  name?: string
  nameKey?: MessageKey
  /** One line on what it does, shown in the menu. */
  descriptionKey?: MessageKey
  description?: string
  /**
   * What the agent is doing right now. `running` earns Buddy's colour because
   * it is the only state that is happening as you look at it.
   */
  status?: AgentStatus
  /** The model it is pinned to, or undefined when it follows Auto. */
  model?: string
  /** How often it runs on its own, if it does. */
  cadence?: AgentCadence
  /** Project it belongs to, matching the sidebar's Projects group. */
  project?: string
  /** Last run, as a short relative string supplied by the backend. */
  lastRun?: string
  /**
   * Next scheduled run as a 24-hour clock time, or undefined for on-demand
   * agents. A board reads times, not relative words — "09:00" tells you where
   * you are in the day, "in 3 hours" makes you do the arithmetic.
   */
  nextRun?: string
}

export type AgentStatus = 'running' | 'scheduled' | 'idle' | 'failed'
export type AgentCadence = 'daily' | 'weekly' | 'monthly' | 'manual'

/** The default recipient, and the only one that ships with the product. */
export const BUDDY: Agent = {
  id: 'buddy',
  kind: 'buddy',
  nameKey: 'agents.buddy.name',
  descriptionKey: 'agents.buddy.description',
}

/**
 * UI fixtures — NOT product content.
 *
 * No backend exists yet, so this list stands in so the agent rail can be
 * designed and reviewed against realistic rows. Every entry is invented, and
 * none of it may leak into copy, screenshots for customers, or claims about
 * what Klax ships. Delete this array the moment real agents arrive; the flag
 * below is the single switch.
 */
export const FIXTURE_AGENTS: Agent[] = [
  {
    id: 'weekly-digest',
    kind: 'agent',
    name: 'Weekly ops digest',
    description: 'Pulls the numbers together and writes the Monday summary.',
    status: 'scheduled',
    cadence: 'weekly',
    model: 'Auto',
    project: 'Project 001',
    lastRun: '2d ago',
    nextRun: '09:00',
  },
  {
    id: 'competitor-watch',
    kind: 'agent',
    name: 'Competitor watch',
    description: 'Reads what competitors published and flags what matters.',
    status: 'running',
    cadence: 'daily',
    model: 'Gemini 3.1',
    project: 'Project 001',
    lastRun: 'now',
    nextRun: '07:30',
  },
  {
    id: 'invoice-chaser',
    kind: 'agent',
    name: 'Invoice chaser',
    description: 'Follows up on anything unpaid, politely, on a schedule.',
    status: 'scheduled',
    cadence: 'weekly',
    model: 'Auto',
    project: 'Project 230',
    lastRun: '6h ago',
    nextRun: '17:00',
  },
  {
    id: 'reply-drafter',
    kind: 'agent',
    name: 'Reply drafter',
    description: 'Drafts support answers from your own docs.',
    status: 'idle',
    cadence: 'manual',
    model: 'GPT image 2.0',
    project: 'TeamWork 001',
    lastRun: '3w ago',
  },
  {
    id: 'meeting-prep',
    kind: 'agent',
    name: 'Meeting prep',
    description: 'Reads the material before your meetings, hands you three points.',
    status: 'failed',
    cadence: 'daily',
    model: 'Auto',
    project: 'Hello World!',
    lastRun: '1d ago',
    nextRun: '08:15',
  },
  {
    id: 'process-writer',
    kind: 'agent',
    name: 'Process writer',
    description: 'Turns a walkthrough into an SOP anyone can follow.',
    status: 'idle',
    cadence: 'manual',
    model: 'Auto',
    project: 'Project 230',
    lastRun: '1w ago',
  },
]

/**
 * Flip to false to see the product's real state: no agents, honest empty
 * states everywhere. This is the only line that decides whether fixtures show.
 */
export const USE_FIXTURE_AGENTS = true

/** Agents the user has built. Empty until a backend exists. */
export const USER_AGENTS: Agent[] = USE_FIXTURE_AGENTS ? FIXTURE_AGENTS : []

export function agentName(agent: Agent, t: (key: MessageKey) => string): string {
  return agent.name ?? (agent.nameKey ? t(agent.nameKey) : agent.id)
}

export function agentDescription(
  agent: Agent,
  t: (key: MessageKey) => string,
): string | undefined {
  return agent.description ?? (agent.descriptionKey ? t(agent.descriptionKey) : undefined)
}
