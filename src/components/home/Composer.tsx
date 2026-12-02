import { useLayoutEffect, useRef } from 'react'
import { ArrowUp, ChevronDown, Mic, Plus, SlidersHorizontal, type LucideIcon } from 'lucide-react'
import { useI18n } from '../../i18n'
import { COMPOSER_MODES, type ComposerMode } from './composerModes'
import { AgentSelector } from './AgentSelector'
import { BUDDY, agentName, type Agent } from '../../lib/agents'

/**
 * The toolbar draws from Lucide (the set shadcn/ui ships), not from the Figma
 * exports the rest of the app uses.
 *
 * The exports were each drawn on their own grid — different canvases, different
 * padding, different stroke weights — so matching them optically meant carrying
 * a measured fill fraction per file. One library removes the problem at the
 * source: every glyph is a 24 canvas with the same 2px stroke, so a single
 * `size` is a single drawn size and `strokeWidth` is one number for the row.
 */
const TOOL_ICON_PX = 17
const TOOL_STROKE = 1.75

/** The field's height, and the ceiling past which the prompt scrolls instead
 *  of pushing the toolbar off screen. */
const FIELD_MIN_PX = 58
const FIELD_MAX_PX = 168

type ComposerProps = {
  /** Applied to the text field, so a skip link can land on it. */
  id?: string
  value: string
  onChange: (value: string) => void
  onFocus?: () => void
  /** True for one beat after Buddy dives in, to light the box up. */
  awake?: boolean
  mode: ComposerMode | null
  onModeChange: (mode: ComposerMode | null) => void
  /** Who the prompt is addressed to. Buddy by default. */
  agent?: Agent
  onAgentChange?: (agent: Agent) => void
  /** Asking for a brand new agent, from the recipient menu. */
  onCreateAgent?: () => void
  /** Set while Buddy is still landing in the chip. */
  agentArriving?: boolean
  /** Whether Buddy has taken the recipient seat — see `AgentSelector`. */
  buddySeated?: boolean
  /** Raised while the recipient list is open — see `AgentSelector`. */
  onAgentMenuOpenChange?: (open: boolean) => void
  /** Ref for the recipient control, so Buddy knows where to dive. */
  agentSlotRef?: React.RefObject<HTMLDivElement | null>
}

/**
 * One control shared by every button inside the box: quiet and borderless,
 * filling with brand only when its option is the active one.
 *
 * Deliberately one size in every state. The box used to open up when the user
 * entered it — taller field, larger outlined buttons — but a control that
 * changes size at the moment you reach for it is a target that moved.
 */
function ToolButton({
  icon: Icon,
  label,
  active = false,
  pressed,
  onClick,
  className = '',
}: {
  icon: LucideIcon
  label: string
  active?: boolean
  pressed?: boolean
  onClick?: () => void
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      className={`flex size-[32px] shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-pill)] border border-solid transition-colors duration-200 ${
        active
          ? 'border-transparent bg-brand-300 text-grey-950'
          : 'border-transparent text-grey-600 hover:bg-grey-50 hover:text-grey-950'
      } ${className}`}
    >
      <Icon size={TOOL_ICON_PX} strokeWidth={TOOL_STROKE} aria-hidden />
    </button>
  )
}

/**
 * Prompt composer. Everything the box can do lives in one toolbar row: the
 * attachment and settings controls, the four task options, then model, voice
 * and send. The options are icon toggles rather than labelled chips because
 * labels do not fit beside the model selector at this width — each carries its
 * name as its accessible name and tooltip, and the placeholder says out loud
 * which one is active.
 */
export function Composer({
  id,
  value,
  onChange,
  onFocus,
  awake = false,
  mode,
  onModeChange,
  agent = BUDDY,
  onAgentChange,
  onCreateAgent,
  agentArriving = false,
  buddySeated = true,
  onAgentMenuOpenChange,
  agentSlotRef,
}: ComposerProps) {
  const { t } = useI18n()
  const fieldRef = useRef<HTMLTextAreaElement>(null)
  const canSend = value.trim().length > 0

  /**
   * The field grows with the prompt up to a ceiling, then scrolls. A fixed
   * two-line box turns anything longer than a sentence into a peephole, which
   * is the wrong shape for "describe what you want done".
   */
  useLayoutEffect(() => {
    const field = fieldRef.current
    if (!field) return
    field.style.height = 'auto'
    field.style.height = `${Math.min(
      Math.max(field.scrollHeight, FIELD_MIN_PX),
      FIELD_MAX_PX,
    )}px`
  }, [value])

  return (
    <div
      /* One calm shape: a single rounded container with a hairline edge and a
         resting shadow, roomy enough that the prompt is obviously the centre
         of gravity on this screen.

         Deliberately not `overflow-hidden`. The agent menu opens upward out of
         the toolbar and clipping the box clipped the menu with it; the toolbar
         rounds its own bottom corners instead, which is the only thing the
         clipping was doing here. */
      className={`composer w-[720px] rounded-[var(--radius-composer)] border border-solid border-rule bg-white shadow-[var(--shadow-resting)] ${
        awake ? 'composer--awake' : ''
      }`}
    >
      {/* The prompt line: whatever is attached to this prompt sits at the start
          of it, and the text continues beside it. */}
      <div className="flex items-start gap-[10px] px-[20px] pt-[18px]">
        <textarea
          ref={fieldRef}
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onFocus={onFocus}
          aria-label={t('composer.label')}
          placeholder={
            mode
              ? t(mode.placeholderKey)
              : agent.kind === 'buddy'
                ? t('composer.placeholder')
                : t('agents.askAgent', { name: agentName(agent, t) })
          }
          rows={2}
          style={{ minHeight: FIELD_MIN_PX, maxHeight: FIELD_MAX_PX }}
          className="composer__field block min-w-0 flex-1 resize-none overflow-y-auto border-0 bg-transparent pb-[6px] text-[length:var(--text-base)]/[var(--leading-relaxed)] text-grey-900 outline-none placeholder:text-grey-500"
        />
      </div>

      {/* Solid, not blurred: a backdrop-filter here samples the canvas and the
          brand glow behind the box, which reads as a grey haze across the
          strip. The hairline is what separates it from the text field. */}
      <div
        className="flex h-[60px] items-center justify-between gap-[10px] rounded-b-[calc(var(--radius-composer)-1px)] bg-white px-[16px] pb-[6px]"
      >
        <div className="flex min-w-0 items-center gap-[4px]">
          {/* The box's own two controls first, then who receives the prompt.
              The recipient is the one thing here carrying a label and a fill,
              so it holds the eye from any position in the row — putting the
              two quiet icons ahead of it lets it sit against the task options
              it belongs with instead of alone at the edge. */}
          <ToolButton icon={Plus} label={t('composer.attach')} />
          <ToolButton icon={SlidersHorizontal} label={t('composer.settings')} />

          <div ref={agentSlotRef} className="ml-[6px] shrink-0">
            <AgentSelector
              value={agent}
              onChange={(next) => onAgentChange?.(next)}
              onCreateAgent={onCreateAgent}
              arriving={agentArriving}
              buddySeated={buddySeated}
              onOpenChange={onAgentMenuOpenChange}
            />
          </div>

          {/* The two groups are separated by distance, not by a drawn line: at
              this size the rule was a mark doing a job the gap already does. */}
          <div
            role="group"
            aria-label={t('composer.group')}
            className="ml-[14px] flex items-center gap-[4px]"
          >
            {COMPOSER_MODES.map((option) => {
              const selected = mode?.id === option.id
              return (
                <ToolButton
                  key={option.id}
                  icon={option.icon}
                  label={t(option.labelKey)}
                  active={selected}
                  pressed={selected}
                  onClick={() => onModeChange(selected ? null : option)}
                />
              )
            })}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-[8px]">
          <button
            type="button"
            aria-label={t('composer.modelLabel', { model: t('composer.model') })}
            className="group flex h-[32px] min-w-0 cursor-pointer items-center gap-[2px] rounded-[var(--radius-pill)] pr-[6px] pl-[12px] text-grey-600 transition-colors duration-200 hover:bg-grey-50 hover:text-grey-950"
          >
            {/* Truncates rather than pushing the row wide: the model name is
                translated, and this row has no spare width. */}
            <span className="max-w-[96px] truncate text-sm/[var(--leading-snug)] text-grey-900">
              {t('composer.model')}
            </span>
            <ChevronDown size={16} strokeWidth={TOOL_STROKE} aria-hidden />
          </button>

          <ToolButton icon={Mic} label={t('composer.dictate')} />

          {/* Send is the box's primary action, so it is drawn from tokens
              rather than shipped as a baked disc: the exported asset was a grey
              circle with an off-palette #909090 arrow, which read as disabled
              in every state and could never take the brand fill. */}
          <button
            type="button"
            disabled={!canSend}
            aria-label={t('composer.send')}
            title={t('composer.send')}
            className={`ml-[4px] flex size-[38px] shrink-0 items-center justify-center rounded-[var(--radius-pill)] transition-colors duration-200 ${
              canSend
                ? 'cursor-pointer bg-grey-950 text-white hover:bg-grey-800'
                : 'cursor-not-allowed bg-grey-100 text-grey-400'
            }`}
          >
            <ArrowUp size={18} strokeWidth={2} aria-hidden />
          </button>
        </div>
      </div>
    </div>
  )
}
