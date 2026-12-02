import { useEffect, useId, useRef, useState } from 'react'
import { useI18n } from '../../i18n'
import { BuddyFace } from '../buddy'
import { TintIcon } from '../ui/Icon'
import { agentName, BUDDY, USER_AGENTS, type Agent } from '../../lib/agents'
import iconArrowDown from '../../assets/icons/arrow-down-01.svg'
import iconCreateAgent from '../../assets/icons/action-create-agent.svg'

type AgentSelectorProps = {
  value: Agent
  onChange: (agent: Agent) => void
  onCreateAgent?: () => void
  /** Set while Buddy is still arriving, so the chip pops in with it. */
  arriving?: boolean
  /**
   * Reported so the screen can put its own layers in order while the list is
   * up. The menu's `z-30` only ranks it inside the composer's stacking
   * context, so it cannot out-rank a sibling layer of the column — Buddy
   * floats over the work at `z-20` and would otherwise cover the list.
   */
  onOpenChange?: (open: boolean) => void
  /**
   * Whether Buddy has actually landed in the box. Buddy is the default
   * recipient, but it is a character that visibly travels here — while it is
   * still hovering outside, naming it in the chip claims something the screen
   * is contradicting.
   */
  buddySeated?: boolean
}

/**
 * The composer's recipient control: who is going to do this.
 *
 * It sits in the row's first slot because it is read first — the prompt means
 * something different depending on who receives it. Buddy is the default and
 * is drawn as its own face rather than an avatar, so the character and the
 * agent list share one control instead of competing for the same job.
 *
 * The chip only ever names a recipient that is really there. Until Buddy takes
 * the seat it stands open — a dashed outline asking to be filled — and the
 * first click into the box closes the question by bringing Buddy in.
 */
export function AgentSelector({
  value,
  onChange,
  onCreateAgent,
  arriving = false,
  buddySeated = true,
  onOpenChange,
}: AgentSelectorProps) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const listId = useId()

  const options: Agent[] = [BUDDY, ...USER_AGENTS]

  // One report per change, wherever the menu was opened or closed from.
  useEffect(() => {
    onOpenChange?.(open)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  // Close on outside pointer or Escape, and hand focus back to the trigger.
  useEffect(() => {
    if (!open) return

    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      setOpen(false)
      buttonRef.current?.focus()
    }

    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  function choose(agent: Agent) {
    onChange(agent)
    setOpen(false)
    buttonRef.current?.focus()
  }

  /** A user agent is attached, so there is something to detach from. */
  const attached = value.kind !== 'buddy'
  /** No recipient in the seat yet: Buddy is the default but has not arrived. */
  const vacant = !attached && !buddySeated

  return (
    <div ref={rootRef} className="relative shrink-0">
      {/* The pill is a container, not a control: with an agent attached it
          holds two separate actions — open the list, and send the prompt back
          to Buddy — and a button inside a button is not valid markup. The
          border and fill live here so the two still read as one chip. */}
      <div
        className={`agent-chip flex h-[32px] items-center rounded-[var(--radius-pill)] border transition-all duration-300 ${
          arriving ? 'agent-chip--arriving' : ''
        } ${attached ? 'pr-[3px] pl-[4px]' : 'pr-[6px] pl-[10px]'} ${
          vacant ? 'border-dashed' : 'border-solid'
        } ${
          open
            ? 'border-grey-950 bg-brand-300 text-grey-950'
            : vacant
              ? 'border-grey-400 bg-transparent text-grey-500 hover:border-grey-950 hover:text-grey-950'
              : 'border-grey-100 bg-white text-grey-600 hover:border-grey-400 hover:text-grey-950'
        }`}
      >
        <button
          ref={buttonRef}
          type="button"
          onClick={() => setOpen((isOpen) => !isOpen)}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-label={vacant ? t('agents.empty') : `${t('agents.label')} ${agentName(value, t)}`}
          title={t('agents.change')}
          className="flex h-full min-w-0 cursor-pointer items-center gap-[4px] rounded-[var(--radius-pill)]"
        >
          {attached ? (
            <span
              aria-hidden
              className="flex size-[24px] shrink-0 items-center justify-center rounded-[var(--radius-pill)] bg-grey-100 text-[11px] font-medium text-grey-900"
            >
              {agentName(value, t).slice(0, 1).toUpperCase()}
            </span>
          ) : null}
          {/* An agent's name is user data of unknown length, so it is clamped.
              The empty label is our own copy — it gets the width it needs, in
              every language, rather than being cut to fit a rule meant for
              names. */}
          <span
            className={`text-sm/[var(--leading-tight)] ${
              vacant
                ? 'whitespace-nowrap text-grey-500'
                : 'max-w-[104px] truncate font-medium text-grey-950'
            }`}
          >
            {vacant ? t('agents.empty') : agentName(value, t)}
          </span>
          {attached ? null : <TintIcon src={iconArrowDown} size={16} />}
        </button>

        {/* With an agent attached the chevron's slot becomes the way out of it.
            The list is still one click away on the name beside it, so nothing
            is lost by spending this slot on the harder-to-reach action. */}
        {attached ? (
          <button
            type="button"
            onClick={() => onChange(BUDDY)}
            aria-label={t('agents.detach', { name: agentName(value, t) })}
            title={t('agents.detach', { name: agentName(value, t) })}
            className="ml-[2px] flex size-[24px] shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-pill)] text-grey-500 transition-colors duration-200 hover:bg-grey-100 hover:text-grey-950"
          >
            <svg viewBox="0 0 16 16" aria-hidden className="size-[13px]">
              <path
                d="M4 4l8 8M12 4l-8 8"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
              />
            </svg>
          </button>
        ) : null}
      </div>

      {open ? (
        <div
          id={listId}
          role="listbox"
          aria-label={t('agents.label')}
          /* Names only, one line each — this is a picker, not a catalogue, and
             the roster is read by scanning it. Still capped and scrollable,
             because the list grows and the gap above the composer does not. */
          className="agent-menu absolute bottom-[calc(100%+8px)] left-0 z-30 max-h-[min(300px,calc(100vh-200px))] w-[240px] overflow-y-auto overscroll-contain rounded-[var(--radius-card)] border border-solid border-rule bg-white p-[4px] shadow-[var(--shadow-lifted)]"
        >
          {options.map((agent) => {
            const selected = !vacant && agent.id === value.id
            return (
              <button
                key={agent.id}
                type="button"
                role="option"
                aria-selected={selected}
                onClick={() => choose(agent)}
                className={`flex w-full cursor-pointer items-center gap-[8px] rounded-[var(--radius-control)] px-[8px] py-[6px] text-left transition-colors duration-200 ${
                  selected ? 'bg-brand-50' : 'hover:bg-grey-50'
                }`}
              >
                {agent.kind === 'buddy' ? (
                  <BuddyFace mood="idle" size="sm" className="size-[22px]" />
                ) : (
                  <span
                    aria-hidden
                    className="flex size-[22px] shrink-0 items-center justify-center rounded-[var(--radius-pill)] bg-grey-100 text-[11px] font-medium text-grey-900"
                  >
                    {agentName(agent, t).slice(0, 1).toUpperCase()}
                  </span>
                )}
                <span className="min-w-0 flex-1 truncate text-sm/[var(--leading-tight)] font-medium text-grey-950">
                  {agentName(agent, t)}
                </span>
                {selected ? (
                  <svg viewBox="0 0 16 16" aria-hidden className="size-[13px] shrink-0 text-grey-950">
                    <path
                      d="M3 8.5l3.2 3.2L13 5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                ) : null}
              </button>
            )
          })}

          <p className="px-[8px] pt-[8px] pb-[2px] text-sm/[14px] text-grey-500">
            {t('agents.yours')}
          </p>

          {USER_AGENTS.length === 0 ? (
            <p className="px-[8px] pb-[8px] text-sm/[var(--leading-relaxed)] text-grey-500">
              {t('agents.none')}
            </p>
          ) : null}

          <button
            type="button"
            onClick={() => {
              setOpen(false)
              onCreateAgent?.()
            }}
            className="mt-[2px] flex w-full cursor-pointer items-center gap-[8px] rounded-[var(--radius-control)] border-t border-solid border-grey-100 px-[8px] py-[8px] text-left text-sm/[var(--leading-tight)] font-medium text-grey-950 transition-colors duration-200 hover:bg-grey-50"
          >
            <TintIcon src={iconCreateAgent} size={18} className="text-grey-600" />
            {t('agents.create')}
          </button>
        </div>
      ) : null}
    </div>
  )
}
