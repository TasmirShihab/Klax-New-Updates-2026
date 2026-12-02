import { ArrowUp, Globe, Lock } from 'lucide-react'
import { useI18n } from '../../i18n'
import {
  GUARDRAILS,
  KNOWLEDGE_FOLDERS,
  MODELS,
  SKILLS,
  SUB_AGENTS,
  TOOLS,
  type AgentDraft,
} from '../../lib/agentDraft'

/**
 * The agent as the people who use it will meet it.
 *
 * Not the configuration panel — that is what the user is answering their way
 * through, and repeating it here would show the same list twice. This is the
 * other side of those answers: the name, the greeting it opens with, and a
 * plain sentence of what it may read and do. It is how you check that the
 * settings added up to the thing you wanted.
 *
 * It is a mock and says so by being inert: the field cannot be typed into. A
 * preview that accepts input invites the user to start using something that
 * does not exist yet.
 */
export function AgentPreview({ draft }: { draft: AgentDraft }) {
  const { t } = useI18n()

  const name = draft.name.trim()
  const model = MODELS.find((entry) => entry.id === draft.model) ?? MODELS[0]
  const greeting =
    draft.greeting.trim() ||
    (name ? t('agentBuild.greeting.default', { name }) : '')

  const label = (catalogue: { id: string; labelKey: never }[], items: string[]) =>
    catalogue.filter((entry) => items.includes(entry.id)).map((entry) => t(entry.labelKey))

  const reads = label(KNOWLEDGE_FOLDERS as never, draft.knowledge.items)
  const uses = [
    ...label(TOOLS as never, draft.tools.items),
    ...label(SKILLS as never, draft.skills.items),
  ]
  const helpers = label(SUB_AGENTS as never, draft.subAgents.items)
  const limits = label(GUARDRAILS as never, draft.guardrails.items)

  return (
    <section
      aria-label={t('agentBuild.preview')}
      className="flex h-full min-h-0 flex-col overflow-hidden rounded-[var(--radius-composer)] border border-solid border-rule bg-grey-50"
    >
      <header className="flex shrink-0 items-center justify-between gap-[10px] border-b border-solid border-rule px-[18px] py-[14px]">
        <span className="text-sm/[var(--leading-snug)] font-medium text-grey-950">
          {t('agentBuild.preview')}
        </span>
        <span className="flex items-center gap-[6px] text-xs/[var(--leading-snug)] text-grey-500">
          {draft.visibility === 'public' ? (
            <Globe size={13} strokeWidth={1.75} />
          ) : (
            <Lock size={13} strokeWidth={1.75} />
          )}
          {t(`agentBuild.visibility.${draft.visibility}`)}
        </span>
      </header>

      <div className="flex min-h-0 flex-1 flex-col justify-between gap-[16px] p-[18px]">
        <div className="flex flex-col gap-[14px]">
          <div>
            <p className="text-[length:var(--text-lg)]/[var(--leading-snug)] font-medium text-grey-950">
              {name || t('agentBuild.untitled')}
            </p>
            {draft.description.trim() ? (
              <p className="mt-[4px] text-sm/[var(--leading-relaxed)] text-grey-600">
                {draft.description}
              </p>
            ) : null}
          </div>

          {/* What it opens with, in the shape it will actually appear. */}
          {greeting ? (
            <p className="rounded-[var(--radius-card)] rounded-tl-[var(--radius-xs)] border border-solid border-rule bg-surface px-[14px] py-[11px] text-sm/[var(--leading-relaxed)] text-grey-900">
              {greeting}
            </p>
          ) : null}

          <div className="flex flex-col gap-[6px]">
            <Line label={t('agentBuild.previewModel')} items={[t(model.labelKey)]} />
            <Line label={t('agentBuild.previewReads')} items={reads} />
            <Line label={t('agentBuild.previewUses')} items={uses} />
            <Line label={t('agentBuild.previewHelpers')} items={helpers} />
            <Line label={t('agentBuild.previewAlways')} items={limits} muted />
          </div>
        </div>

        {/* The agent's own box, drawn but dead — see the note above. */}
        <div
          aria-hidden
          className="flex items-center gap-[10px] rounded-[var(--radius-composer)] border border-solid border-rule bg-surface px-[14px] py-[11px]"
        >
          <span className="flex-1 truncate text-sm/[var(--leading-relaxed)] text-grey-400">
            {t('agentBuild.previewPlaceholder', { name: name || t('agentBuild.untitled') })}
          </span>
          <span className="flex size-[28px] shrink-0 items-center justify-center rounded-[var(--radius-pill)] bg-grey-100 text-grey-400">
            <ArrowUp size={15} strokeWidth={2} />
          </span>
        </div>
      </div>
    </section>
  )
}

/** One fact about the agent, left out entirely when there is nothing to say. */
function Line({ label, items, muted = false }: { label: string; items: string[]; muted?: boolean }) {
  if (items.length === 0) return null

  return (
    <p className="text-sm/[var(--leading-relaxed)]">
      <span className="text-grey-500">{label} </span>
      <span className={muted ? 'text-grey-500' : 'text-grey-900'}>{items.join(', ')}</span>
    </p>
  )
}
