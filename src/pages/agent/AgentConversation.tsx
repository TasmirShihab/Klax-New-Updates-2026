import { useEffect, useRef, useState } from 'react'
import { ArrowUp } from 'lucide-react'
import { useI18n } from '../../i18n'
import { BuddyDialogue } from '../../components/buddy/BuddyDialogue'
import { BuddyPresence } from '../../components/buddy/BuddyPresence'
import { useBuddyVoice } from '../../components/buddy/useBuddyVoice'
import {
  AGENT_STEPS,
  CREATION_STEPS,
  choose,
  optionsFor,
  selectionFor,
  type AgentDraft,
} from '../../lib/agentDraft'

type Props = {
  draft: AgentDraft
  onDraft: (next: AgentDraft) => void
  index: number
  onIndex: (next: number) => void
  onDone: () => void
}

/** The question after the last required one — where the offer to stop sits. */
const FIRST_OPTIONAL = CREATION_STEPS.length

/**
 * Building the agent by talking to Buddy.
 *
 * Buddy asks one thing at a time; the workspace beside it fills in. The shape
 * is onboarding's, because it is the same act and the user has already learned
 * it: balloon, offered answers above the field, field for anything they do not
 * cover.
 *
 * The one structural move is the pause after the third question. Name,
 * description and visibility make an agent; everything after them has a working
 * default. So Buddy stops there and says so, rather than marching the user
 * through eight more questions they were never required to answer — which is
 * the difference between a product that configures itself and a form.
 */
export function AgentConversation({ draft, onDraft, index, onIndex, onDone }: Props) {
  const { t } = useI18n()
  const voice = useBuddyVoice()
  const [typed, setTyped] = useState('')
  /** True at the boundary: the agent exists, the rest is the user's choice. */
  const [offeringRest, setOfferingRest] = useState(false)
  const fieldRef = useRef<HTMLInputElement>(null)
  /** The question Buddy has already asked, so it is not repeated on re-render. */
  const spoken = useRef<number | null>(null)

  const step = AGENT_STEPS[index]
  const options = optionsFor(step.id)
  const chosen = selectionFor(draft, step.id)
  const isLast = index === AGENT_STEPS.length - 1

  /**
   * Buddy asks whichever question is current — including when the section list
   * moved it there rather than the conversation. The balloon is the only place
   * the question is written, so it has to follow every way of changing it.
   */
  useEffect(() => {
    if (spoken.current === index) return
    spoken.current = index
    void voice.say(t(AGENT_STEPS[index].questionKey))
  }, [voice, t, index])

  function go(next: number) {
    setTyped('')
    onIndex(next)
  }

  /**
   * Forward. Required answers gate: without a name and a description there is
   * no agent, so the arrow does nothing rather than skipping past them.
   */
  function advance() {
    const value = typed.trim()

    if (step.id === 'name') {
      const name = value || draft.name
      if (!name) return
      onDraft({ ...draft, name })
      go(index + 1)
      return
    }

    if (step.id === 'description') {
      const description = value || draft.description
      if (!description) return
      onDraft({ ...draft, description })
      go(index + 1)
      return
    }

    if (step.id === 'basePrompt') {
      if (value) onDraft({ ...draft, basePrompt: value })
      go(index + 1)
      return
    }

    if (step.id === 'greeting') {
      onDraft({
        ...draft,
        greeting: value || t('agentBuild.greeting.default', { name: draft.name }),
      })
      go(index + 1)
      return
    }

    if (isLast) {
      onDone()
      return
    }

    // The agent is made. Ask once whether to carry on rather than assuming.
    if (index + 1 === FIRST_OPTIONAL) {
      setOfferingRest(true)
      spoken.current = null
      void voice.say(t('agentBuild.stopHere'))
      return
    }

    go(index + 1)
  }

  if (offeringRest) {
    return (
      <div className="buddy-room__column" aria-label={t('agentBuild.title')}>
        <BuddyDialogue line={voice.line} talking={voice.talking} />
        <BuddyPresence talking={voice.talking} energy={voice.energy} />

        <div className="buddy-suggestions" role="group" aria-label={t('agentBuild.stopHere')}>
          <button
            type="button"
            className="buddy-suggestions__tool"
            onClick={() => {
              setOfferingRest(false)
              go(FIRST_OPTIONAL)
            }}
          >
            {t('agentBuild.setUpNow')}
          </button>
          <button type="button" className="buddy-suggestions__tool" onClick={onDone}>
            {t('agentBuild.leaveDefaults')}
          </button>
        </div>
      </div>
    )
  }

  const placeholder =
    step.id === 'name'
      ? t('agentBuild.name.placeholder')
      : step.id === 'description'
        ? t('agentBuild.description.placeholder')
        : t('agentBuild.orType')

  return (
    <div className="buddy-room__column" aria-label={t('agentBuild.title')}>
      <BuddyDialogue line={voice.line} talking={voice.talking} />
      <BuddyPresence talking={voice.talking} energy={voice.energy} />

      {/* Whether this answer is needed at all, said before it is asked for. */}
      <p className="text-xs/[var(--leading-snug)] text-grey-500">
        {index < FIRST_OPTIONAL ? t('agentBuild.required') : t('agentBuild.optional')}
      </p>

      {options.length ? (
        <div className="buddy-suggestions" role="group" aria-label={t(step.questionKey)}>
          {options.map((option) => {
            const on = chosen.includes(option.id)
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={on}
                onClick={() => onDraft(choose(draft, step.id, option.id))}
                className={on ? 'buddy-suggestions__tool is-on' : 'buddy-suggestions__tool'}
              >
                {t(option.labelKey)}
              </button>
            )
          })}
        </div>
      ) : null}

      <form
        className="buddy-composer"
        onSubmit={(event) => {
          event.preventDefault()
          advance()
        }}
      >
        <label className="sr-only" htmlFor="agent-answer">
          {t(step.questionKey)}
        </label>

        <div className="buddy-composer__field">
          <input
            ref={fieldRef}
            id="agent-answer"
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            placeholder={placeholder}
            autoComplete="off"
          />
          <button type="submit" aria-label={isLast ? t('agentBuild.finish') : t('agentBuild.next')}>
            <ArrowUp size={16} strokeWidth={2} aria-hidden />
          </button>
        </div>
      </form>

      {/* Optional questions can be walked past; required ones cannot. */}
      {index >= FIRST_OPTIONAL && !isLast ? (
        <button
          type="button"
          onClick={() => go(index + 1)}
          className="cursor-pointer text-sm/[var(--leading-snug)] text-grey-500 underline decoration-grey-200 underline-offset-4 transition-colors hover:text-grey-950"
        >
          {t('agentBuild.skip')}
        </button>
      ) : null}
    </div>
  )
}
