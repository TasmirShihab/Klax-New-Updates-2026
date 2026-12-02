import { X } from 'lucide-react'
import { useI18n } from '../../i18n'
import { AgentConversation } from './AgentConversation'
import { AgentPreview } from './AgentPreview'
import { AgentSectionNav } from './AgentSectionNav'
import {
  AGENT_STEPS,
  WORKSPACE_SECTIONS,
  stepIndexOf,
  type AgentDraft,
} from '../../lib/agentDraft'
import logoKlax from '../../assets/img/logo-klax.svg'

type Props = {
  draft: AgentDraft
  onDraft: (next: AgentDraft) => void
  index: number
  onIndex: (next: number) => void
  onClose: () => void
  onCreated: (name: string) => void
}

/**
 * Creating an agent, in three columns: where you are, what is being asked, and
 * what it adds up to.
 *
 * The sections run down the left as a list, so the shape of an agent is visible
 * from the first question rather than discovered a screen at a time. Buddy asks
 * in the middle. The right is the agent as the people who use it will meet it —
 * not the settings again, which is what the middle column is already for.
 *
 * The navigation marks the section the current question belongs to and moves
 * with the conversation; clicking one takes the conversation there.
 */
export function CreateAgent({ draft, onDraft, index, onIndex, onClose, onCreated }: Props) {
  const { t } = useI18n()
  const step = AGENT_STEPS[index]

  return (
    <div className="flex h-screen w-full flex-col bg-canvas">
      <header className="flex shrink-0 items-center justify-between px-[24px] py-[16px]">
        <img src={logoKlax} alt="Klax" width={70} height={32} className="h-[32px] w-[70px]" />

        <button
          type="button"
          onClick={onClose}
          aria-label={t('agentBuild.close')}
          title={t('agentBuild.close')}
          className="flex size-[32px] cursor-pointer items-center justify-center rounded-[var(--radius-control)] text-grey-600 transition-colors duration-200 hover:bg-grey-100 hover:text-grey-950"
        >
          <X size={18} strokeWidth={1.75} />
        </button>
      </header>

      <div className="grid min-h-0 flex-1 gap-[16px] px-[16px] pb-[16px] lg:grid-cols-[180px_minmax(0,1fr)_400px]">
        <div className="hidden pt-[8px] lg:block">
          <AgentSectionNav
            current={step.tab}
            onSelect={(section) => {
              const first = WORKSPACE_SECTIONS.find((entry) => entry.id === section)?.firstStep
              if (first) onIndex(stepIndexOf(first))
            }}
          />
        </div>

        <div className="buddy-room min-h-0">
          <AgentConversation
            draft={draft}
            onDraft={onDraft}
            index={index}
            onIndex={onIndex}
            onDone={() => onCreated(draft.name || t('agentBuild.untitled'))}
          />
        </div>

        {/* Hidden rather than stacked on a narrow window: the questions are the
            job, and this is the commentary on them. */}
        <div className="hidden min-h-0 lg:block">
          <AgentPreview draft={draft} />
        </div>
      </div>
    </div>
  )
}
