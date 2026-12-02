import { useI18n } from '../../i18n'
import { WORKSPACE_SECTIONS, type WorkspaceTab } from '../../lib/agentDraft'

type Props = {
  /** The section the current question belongs to. */
  current: WorkspaceTab
  onSelect: (section: WorkspaceTab) => void
}

/**
 * The agent's sections, down the left edge.
 *
 * A rule runs the height of the list and the section you are in owns its
 * stretch of it — the mark is the list's own edge going dark, not a separate
 * pill or chip. That is what makes a vertical nav read as one continuous thing
 * rather than a stack of buttons.
 *
 * Integrations and Conversations are listed but not offered while the agent is
 * being made: neither can be filled in for something that does not exist yet.
 * They are shown anyway, because the user should be able to see the whole shape
 * of what they are building before they have finished building it.
 */
export function AgentSectionNav({ current, onSelect }: Props) {
  const { t } = useI18n()

  return (
    <nav
      aria-label={t('agentBuild.sections')}
      className="flex flex-col border-l border-solid border-rule"
    >
      {WORKSPACE_SECTIONS.map((section) => {
        const on = section.id === current
        const available = section.firstStep !== null

        return (
          <button
            key={section.id}
            type="button"
            disabled={!available}
            onClick={() => onSelect(section.id)}
            aria-current={on || undefined}
            title={available ? undefined : t('agentBuild.afterCreation')}
            className={`-ml-px cursor-pointer border-l-2 border-solid py-[10px] pl-[16px] text-left text-sm/[var(--leading-snug)] transition-colors duration-200 ${
              on
                ? 'border-grey-950 font-medium text-grey-950'
                : available
                  ? 'border-transparent text-grey-600 hover:border-grey-300 hover:text-grey-950'
                  : 'cursor-not-allowed border-transparent text-grey-300'
            }`}
          >
            {t(section.labelKey)}
          </button>
        )
      })}
    </nav>
  )
}
