import { useEffect, useRef, useState } from 'react'
import { Check, ChevronLeft, ChevronRight, Pencil } from 'lucide-react'
import { BuddyFace } from '../buddy'
import { BuddyDialogue } from '../buddy/BuddyDialogue'
import { TintIcon } from '../ui/Icon'
import { AgentMessage, MessageActions, UserMessage } from './ChatMessage'
import { ring } from './Menu'
import iconOnboarding from '../../assets/icons/onboarding.svg'
import { SETUP_TOTAL, TEAMS, TOOLS, question, reply, type SetupAnswers } from '../../lib/onboarding'

/**
 * Onboarding in Buddy's chat (Figma 8988:195261). Buddy greets you large on the
 * first question; after that each question is a card above the chat box, and
 * what was asked and answered stays in the chat above it. The card's options
 * are the expected way to answer; the chat box and "Something else" take
 * anything else.
 */

/** Skip and Submit: the design's small square-cornered buttons. */
const smallButton = `flex h-[32px] shrink-0 cursor-pointer items-center rounded-[var(--radius-xs)] px-[12px] text-sm font-medium transition-colors ${ring}`

/** The first question: Buddy on its own, asking for a name. */
export function SetupHero() {
  return (
    <div className="setup-hero flex flex-1 flex-col items-center justify-center gap-[24px] py-[24px] [--color-balloon-edge:var(--color-grey-100)] [--color-balloon:var(--color-grey-50)]">
      <BuddyDialogue line={question(0, {})} talking={false} />
      <BuddyFace size={186} className="max-[559px]:hidden" />
      <BuddyFace size="xl" className="min-[560px]:hidden" />
    </div>
  )
}

/** What has been asked and answered before `upTo`, as chat turns. */
export function SetupTranscript({ answers, upTo, at }: { answers: SetupAnswers; upTo: number; at: string }) {
  return (
    <>
      {[0, 1, 2]
        .filter((s) => s < upTo)
        .map((s) => (
          <div key={s} className="flex flex-col gap-[32px] @xl/main:gap-[40px]">
            <AgentMessage name="Buddy" actions={<MessageActions speech={question(s, answers)} details={`Buddy · ${at}`} />}>
              <p className="max-w-[68ch] text-sm/[var(--leading-relaxed)] text-grey-900 @xl/main:px-[16px]">{question(s, answers)}</p>
            </AgentMessage>
            <UserMessage text={reply(s, answers)} />
          </div>
        ))}
    </>
  )
}

/** "Onboarding · 2 of 3" on the chat box's tab, with a way back and forward. */
export function SetupTab({ step, canNext, onBack, onNext, onSkip }: { step: number; canNext: boolean; onBack: () => void; onNext: () => void; /** The first question has no card, so its way out is here. */ onSkip?: () => void }) {
  const n = Math.min(step + 1, SETUP_TOTAL)
  const arrow = `flex size-[26px] cursor-pointer items-center justify-center rounded-[var(--radius-pill)] text-grey-500 transition-colors enabled:hover:bg-grey-100 enabled:hover:text-grey-950 disabled:cursor-default disabled:opacity-40 ${ring}`
  return (
    <div className="flex h-[30px] w-full min-w-0 items-center justify-between gap-[8px] pl-[6px]">
      <span className="flex min-w-0 items-center gap-[8px] text-sm font-medium text-grey-900">
        <TintIcon src={iconOnboarding} size={20} className="shrink-0" />
        <span className="truncate">Onboarding</span>
      </span>
      <span className="flex shrink-0 items-center gap-[4px]">
        {onSkip && (
          <button type="button" onClick={onSkip} aria-label="Skip for now" className={`${smallButton} mr-[4px] h-[26px] px-[8px] text-grey-900 hover:bg-grey-100`}>
            Skip<span className="hidden @md/main:inline">&nbsp;for now</span>
          </button>
        )}
        <button type="button" onClick={onBack} disabled={step === 0} aria-label="Previous question" title="Previous question" className={arrow}>
          <ChevronLeft size={16} strokeWidth={1.6} aria-hidden />
        </button>
        <span className="figures text-sm text-grey-500" aria-live="polite">
          {n} of {SETUP_TOTAL}
        </span>
        <button type="button" onClick={onNext} disabled={!canNext} aria-label="Next question" title="Next question" className={arrow}>
          <ChevronRight size={16} strokeWidth={1.6} aria-hidden />
        </button>
      </span>
    </div>
  )
}

/** Teams take one answer, so a pick is the answer; tools take several and wait for Submit. */
export function SetupQuestion({
  step,
  answers,
  picked,
  onPick,
  onAnswer,
  onSkip,
}: {
  step: 1 | 2
  answers: SetupAnswers
  /** The tools ticked so far, kept by the page so the chat box can add to them. */
  picked: string[]
  onPick: (tools: string[]) => void
  onAnswer: (patch: SetupAnswers) => void
  onSkip: () => void
}) {
  const multi = step === 2
  const [chosen, setChosen] = useState(answers.team)
  const [other, setOther] = useState('')
  const timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])
  const options = multi ? [...TOOLS, ...picked.filter((t) => !TOOLS.includes(t))] : TEAMS

  /* The pick shows for a moment before it is sent, as the design's selected state. */
  const pickTeam = (team: string) => {
    setChosen(team)
    clearTimeout(timer.current)
    const wait = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 260
    timer.current = window.setTimeout(() => onAnswer({ team }), wait)
  }
  const toggle = (tool: string) => onPick(picked.includes(tool) ? picked.filter((t) => t !== tool) : [...picked, tool])

  const addOther = () => {
    const text = other.trim()
    if (!text) return
    if (multi) onPick(picked.some((t) => t.toLowerCase() === text.toLowerCase()) ? picked : [...picked, text])
    else onAnswer({ team: text })
    setOther('')
  }

  const id = `setup-q-${step}`
  return (
    <section aria-labelledby={id} className="step-in flex flex-col gap-[16px] rounded-[var(--radius-control)] border border-solid border-rule bg-surface p-[16px] shadow-[var(--shadow-lifted)] @xl/main:p-[20px]">
      <div className="flex items-start gap-[12px]">
        <BuddyFace size={32} className="shrink-0" />
        <p id={id} className="min-w-0 pt-[5px] text-sm/[var(--leading-relaxed)] font-medium text-grey-900">
          {question(step, answers)}
        </p>
      </div>

      <div role="group" aria-label={multi ? 'Tools' : 'Teams'} className="flex flex-wrap gap-[8px]">
        {options.map((o) => {
          const on = multi ? picked.includes(o) : chosen === o
          return (
            <button
              key={o}
              type="button"
              aria-pressed={on}
              onClick={() => (multi ? toggle(o) : pickTeam(o))}
              className={`flex h-[36px] cursor-pointer items-center gap-[8px] rounded-[var(--radius-pill)] @xl/main:h-[40px] border border-solid px-[12px] text-sm @xl/main:px-[16px] whitespace-nowrap transition-colors ${
                on && !multi ? 'border-grey-950 bg-grey-950 text-white' : 'border-rule bg-surface text-grey-600 hover:bg-grey-50 hover:text-grey-950'
              } ${ring}`}
            >
              {o}
              {multi && (
                <span aria-hidden className={`flex size-[18px] shrink-0 items-center justify-center rounded-[var(--radius-pill)] border-solid ${on ? 'bg-grey-950 text-white' : 'border-[1.5px] border-grey-200'}`}>
                  {on && <Check size={12} strokeWidth={3} />}
                </span>
              )}
            </button>
          )
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-[8px] rounded-[var(--radius-xs)] border border-solid border-grey-50 py-[8px] pr-[8px] pl-[12px]">
        <label className="flex min-w-[160px] flex-1 items-center gap-[12px]">
          <span aria-hidden className="flex size-[20px] shrink-0 items-center justify-center rounded-[var(--radius-xs)] bg-grey-100 text-grey-600">
            <Pencil size={12} strokeWidth={1.8} />
          </span>
          <span className="sr-only">{multi ? 'Another tool' : 'Another team'}</span>
          <input
            value={other}
            onChange={(e) => setOther(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
              e.preventDefault()
              addOther()
            }}
            placeholder="Something else"
            maxLength={60}
            className="h-[32px] min-w-0 flex-1 bg-transparent text-sm text-grey-950 outline-none placeholder:text-grey-500"
          />
        </label>
        <span className="flex items-center gap-[8px]">
          <button type="button" onClick={onSkip} className={`${smallButton} bg-grey-50 text-grey-900 hover:bg-grey-100`}>
            Skip for now
          </button>
          {multi && picked.length > 0 && (
            <button type="button" onClick={() => onAnswer({ tools: picked })} className={`${smallButton} bg-grey-950 text-white hover:bg-grey-800`}>
              Submit
            </button>
          )}
        </span>
      </div>
    </section>
  )
}

/** All three answered: Buddy peeks over the card that sends you on. */
export function SetupFinish({ onTour, onStart }: { onTour: () => void; onStart: () => void }) {
  return (
    <div className="step-in relative mx-[8px] mt-[48px] @xl/main:mx-[16px]">
      <span aria-hidden className="absolute -top-[46px] left-[20px] flex">
        <BuddyFace size={72} />
      </span>
      <div className="relative flex flex-col gap-[12px] rounded-[var(--radius-field)] border border-solid border-rule bg-surface p-[16px] shadow-[var(--shadow-lifted)] @lg/main:flex-row @lg/main:items-center @lg/main:gap-[16px]">
        <p role="status" className="min-w-0 flex-1 text-sm/[var(--leading-relaxed)] font-medium text-grey-900">
          Let’s build something that works for you!
          <br />
          You’re all set to explore <strong className="font-bold">Klax!</strong>
        </p>
        <span className="flex shrink-0 items-center gap-[4px] self-end @lg/main:self-auto">
          <button type="button" onClick={onTour} className={`h-[32px] cursor-pointer rounded-[var(--radius-pill)] bg-surface px-[16px] text-xs font-medium text-grey-950 transition-colors hover:bg-grey-50 ${ring}`}>
            Give me a tour
          </button>
          <button type="button" onClick={onStart} className={`h-[32px] cursor-pointer rounded-[var(--radius-pill)] bg-grey-950 px-[16px] text-xs font-medium text-white transition-colors hover:bg-grey-800 ${ring}`}>
            Start Creating
          </button>
        </span>
      </div>
    </div>
  )
}
