import type { MessageKey } from '../i18n'

/**
 * The agent being built, and the questions Buddy asks to build it.
 *
 * Two layers, and the boundary between them matters:
 *
 * 1. **Creation** — name, description, visibility. Three answers, and the agent
 *    exists. This is the whole of what is required.
 * 2. **Configuration** — model, base prompt, knowledge, tools, skills, sub
 *    agents, greeting, guardrails. Every one of these has a working default, so
 *    the user can stop after layer one and the agent still runs. PRODUCT.md is
 *    explicit that configuration is available but never required to get value,
 *    and this split is where that promise is kept or broken.
 *
 * Buddy asks them one at a time on the left; the workspace on the right is the
 * real configuration panel filling in as the answers land, so the user watches
 * the thing they will later edit being written.
 */

export type Visibility = 'private' | 'public'

export type AgentStepId =
  | 'name'
  | 'description'
  | 'visibility'
  | 'model'
  | 'basePrompt'
  | 'knowledge'
  | 'tools'
  | 'skills'
  | 'subAgents'
  | 'greeting'
  | 'guardrails'

/** Which section of the agent a question is writing into. */
export type WorkspaceTab = 'edit' | 'configuration' | 'integrations' | 'conversations'

/**
 * The agent's sections, as the left-hand navigation lists them.
 *
 * `firstStep` is where clicking one takes the conversation. Integrations and
 * Conversations have none: neither can be filled in for an agent that does not
 * exist yet, so they are listed — the user should see the whole shape of what
 * they are making — but not offered.
 */
export const WORKSPACE_SECTIONS: {
  id: WorkspaceTab
  labelKey: MessageKey
  firstStep: AgentStepId | null
}[] = [
  { id: 'edit', labelKey: 'agentBuild.tabs.edit', firstStep: 'name' },
  { id: 'configuration', labelKey: 'agentBuild.tabs.configuration', firstStep: 'model' },
  { id: 'integrations', labelKey: 'agentBuild.tabs.integrations', firstStep: null },
  { id: 'conversations', labelKey: 'agentBuild.tabs.conversations', firstStep: null },
]

/** Where a section's questions begin, for the navigation to jump to. */
export function stepIndexOf(id: AgentStepId): number {
  return AGENT_STEPS.findIndex((step) => step.id === id)
}

export type AgentStep = {
  id: AgentStepId
  questionKey: MessageKey
  /** The tab that shows what this question changes. */
  tab: WorkspaceTab
  /** Free text rather than a set of offered answers. */
  freeText?: boolean
}

/** The three answers that make an agent. Everything after this is optional. */
export const CREATION_STEPS: AgentStepId[] = ['name', 'description', 'visibility']

export const AGENT_STEPS: AgentStep[] = [
  { id: 'name', questionKey: 'agentBuild.name.question', tab: 'edit', freeText: true },
  {
    id: 'description',
    questionKey: 'agentBuild.description.question',
    tab: 'edit',
    freeText: true,
  },
  { id: 'visibility', questionKey: 'agentBuild.visibility.question', tab: 'edit' },
  { id: 'model', questionKey: 'agentBuild.model.question', tab: 'configuration' },
  {
    id: 'basePrompt',
    questionKey: 'agentBuild.basePrompt.question',
    tab: 'configuration',
    freeText: true,
  },
  { id: 'knowledge', questionKey: 'agentBuild.knowledge.question', tab: 'configuration' },
  { id: 'tools', questionKey: 'agentBuild.tools.question', tab: 'configuration' },
  { id: 'skills', questionKey: 'agentBuild.skills.question', tab: 'configuration' },
  { id: 'subAgents', questionKey: 'agentBuild.subAgents.question', tab: 'configuration' },
  {
    id: 'greeting',
    questionKey: 'agentBuild.greeting.question',
    tab: 'configuration',
    freeText: true,
  },
  { id: 'guardrails', questionKey: 'agentBuild.guardrails.question', tab: 'configuration' },
]

export type AgentOption = { id: string; labelKey: MessageKey }

/**
 * The models on offer. `auto` is first and is the default because vendor
 * neutrality is a product promise — the interface must never assume one
 * provider, and the user should not have to know what a model is to start.
 */
export const MODELS: AgentOption[] = [
  { id: 'auto', labelKey: 'agentBuild.model.auto' },
  { id: 'fast', labelKey: 'agentBuild.model.fast' },
  { id: 'deep', labelKey: 'agentBuild.model.deep' },
]

export const VISIBILITIES: AgentOption[] = [
  { id: 'private', labelKey: 'agentBuild.visibility.private' },
  { id: 'public', labelKey: 'agentBuild.visibility.public' },
]

export const KNOWLEDGE_FOLDERS: AgentOption[] = [
  { id: 'policies', labelKey: 'agentBuild.knowledge.policies' },
  { id: 'products', labelKey: 'agentBuild.knowledge.products' },
  { id: 'reports', labelKey: 'agentBuild.knowledge.reports' },
  { id: 'faq', labelKey: 'agentBuild.knowledge.faq' },
]

export const TOOLS: AgentOption[] = [
  { id: 'search', labelKey: 'agentBuild.tools.search' },
  { id: 'email', labelKey: 'agentBuild.tools.email' },
  { id: 'calendar', labelKey: 'agentBuild.tools.calendar' },
  { id: 'sheets', labelKey: 'agentBuild.tools.sheets' },
]

export const SKILLS: AgentOption[] = [
  { id: 'summarise', labelKey: 'agentBuild.skills.summarise' },
  { id: 'draft', labelKey: 'agentBuild.skills.draft' },
  { id: 'extract', labelKey: 'agentBuild.skills.extract' },
  { id: 'translate', labelKey: 'agentBuild.skills.translate' },
]

export const SUB_AGENTS: AgentOption[] = [
  { id: 'researcher', labelKey: 'agentBuild.subAgents.researcher' },
  { id: 'writer', labelKey: 'agentBuild.subAgents.writer' },
  { id: 'checker', labelKey: 'agentBuild.subAgents.checker' },
]

/** On by default: a guardrail should be removed deliberately, never forgotten. */
export const GUARDRAILS: AgentOption[] = [
  { id: 'onTopic', labelKey: 'agentBuild.guardrails.onTopic' },
  { id: 'privacy', labelKey: 'agentBuild.guardrails.privacy' },
  { id: 'askFirst', labelKey: 'agentBuild.guardrails.askFirst' },
  { id: 'handoff', labelKey: 'agentBuild.guardrails.handoff' },
]

/** A section of the configuration panel that can be switched off wholesale. */
export type Section = { enabled: boolean; items: string[] }

export type AgentDraft = {
  name: string
  description: string
  visibility: Visibility
  model: string
  basePrompt: string
  knowledge: Section
  tools: Section
  skills: Section
  subAgents: Section
  greeting: string
  guardrails: Section
}

/**
 * The default base prompt, shown from the start rather than left blank.
 *
 * An empty prompt box asks a non-technical user to write the one thing they
 * have no way to judge. A working default they can edit asks nothing.
 */
export const DEFAULT_BASE_PROMPT = `You are an agent. Understand the goal and act on it.

Use the capabilities available to you as needed.

- Knowledge base may be available. Search it when relevant.`

export function emptyDraft(): AgentDraft {
  return {
    name: '',
    description: '',
    visibility: 'private',
    model: 'auto',
    basePrompt: DEFAULT_BASE_PROMPT,
    knowledge: { enabled: false, items: [] },
    tools: { enabled: false, items: [] },
    skills: { enabled: false, items: [] },
    subAgents: { enabled: false, items: [] },
    greeting: '',
    guardrails: { enabled: true, items: GUARDRAILS.map((option) => option.id) },
  }
}

/** Which of the draft's list-shaped fields a step writes into, if any. */
export type SectionKey = 'knowledge' | 'tools' | 'skills' | 'subAgents' | 'guardrails'

export function sectionKeyFor(step: AgentStepId): SectionKey | null {
  if (step === 'knowledge' || step === 'tools' || step === 'skills') return step
  if (step === 'subAgents' || step === 'guardrails') return step
  return null
}

export function optionsFor(step: AgentStepId): AgentOption[] {
  if (step === 'visibility') return VISIBILITIES
  if (step === 'model') return MODELS
  if (step === 'knowledge') return KNOWLEDGE_FOLDERS
  if (step === 'tools') return TOOLS
  if (step === 'skills') return SKILLS
  if (step === 'subAgents') return SUB_AGENTS
  if (step === 'guardrails') return GUARDRAILS
  return []
}

export function selectionFor(draft: AgentDraft, step: AgentStepId): string[] {
  if (step === 'visibility') return [draft.visibility]
  if (step === 'model') return [draft.model]
  const key = sectionKeyFor(step)
  return key ? draft[key].items : []
}

/**
 * Answering a question. Single-choice steps replace; sections toggle, and
 * picking the first item in a section switches that section on — the toggle in
 * the panel is a consequence of having chosen something, not a second decision.
 */
export function choose(draft: AgentDraft, step: AgentStepId, id: string): AgentDraft {
  if (step === 'visibility') return { ...draft, visibility: id as Visibility }
  if (step === 'model') return { ...draft, model: id }

  const key = sectionKeyFor(step)
  if (!key) return draft

  const section = draft[key]
  const items = section.items.includes(id)
    ? section.items.filter((item) => item !== id)
    : [...section.items, id]

  return { ...draft, [key]: { enabled: items.length > 0, items } }
}

/** A rough token count for the base prompt, in the panel's own terms. */
export function tokenCount(text: string): number {
  const trimmed = text.trim()
  return trimmed ? Math.ceil(trimmed.length / 4) : 0
}

/** Buddy's proposed greeting, written from the name the user just gave. */
export function suggestedGreeting(draft: AgentDraft, welcome: (name: string) => string): string {
  return draft.greeting || welcome(draft.name)
}
