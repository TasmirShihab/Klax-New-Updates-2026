import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowUp, AudioLines, ChevronDown, FolderOpenDot, Mic, Plus, SlidersHorizontal, Square, type LucideIcon } from 'lucide-react'
import { MenuButton, ring } from './Menu'
import { VoiceBar } from './VoiceBar'
import { TintIcon } from '../ui/Icon'
import iconAgents from '../../assets/icons/menu-agents.svg'
import type { ChatAgent, Project } from '../../lib/agentChat'

/** One line of text in a chat; on home there is room for more. Both include 6px above it. */
const FIELD_MIN = 30
const FIELD_MIN_HOME = 48
const FIELD_MAX = 384
/** What dictating gives, as nothing is really recorded. */
const DICTATED = 'Give me a quick update on where this stands'
const STROKE = 1.6

/** "Choose Agent" on the home page's box. Hidden for now; set to true to bring it back. */
const SHOW_AGENT_CHOICE: boolean = false

function ToolButton({ icon: Icon, label, onClick }: { icon: LucideIcon; label: string; onClick?: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label} className={`flex size-[32px] shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-xs)] text-grey-800 transition-colors duration-150 hover:bg-grey-50 hover:text-grey-950 ${ring}`}>
      <Icon size={20} strokeWidth={STROKE} aria-hidden />
    </button>
  )
}

/**
 * The reply box for a chat with one agent. The project tab sits behind the
 * box's top edge, as in Figma: it is a standing condition of the chat, not part
 * of the sentence being written. Enter sends; Shift+Enter starts a new line.
 * The last button follows what you can do: voice mode while the box is empty,
 * send once there is text, stop while the agent answers.
 */
export function ChatComposer({
  recipient,
  onSend,
  models,
  projects,
  project,
  onProject,
  onAssign,
  placeholder = 'Reply…',
  showProject = true,
  defaultModel,
  agents,
  agent,
  onAgent,
  lifted = false,
  draft,
  initial = '',
  onChange,
  busy = false,
  onStop,
  tab,
  quote,
  quoteId,
}: {
  recipient: string
  onSend: (text: string) => void
  models: string[]
  /** The agent's own projects: choosing one files this chat under it in the sidebar. */
  projects: Project[]
  project?: Project
  /** Absent where a chat cannot be filed (Buddy, or a chat not yet started). */
  onProject?: (id: string | undefined) => void
  /** Opens the agent's project picker. */
  onAssign?: () => void
  placeholder?: string
  /** Off on a project's own page, where the project is already chosen. */
  showProject?: boolean
  /** The model set for the agent in its side panel. */
  defaultModel?: string
  /** On the home page the box also chooses who it is for; nobody means Buddy. */
  agents?: ChatAgent[]
  agent?: ChatAgent
  onAgent?: (id: string | undefined) => void
  /** On the home page: a taller box. */
  lifted?: boolean
  /** Text put in the box, ready to send; `n` changes each time. Never replaces what was already typed. */
  draft?: { text: string; n: number }
  /** What was left unsent in this chat. */
  initial?: string
  onChange?: (text: string) => void
  /** The agent is answering, so it can be stopped. */
  busy?: boolean
  onStop?: () => void
  /** Shown on the tab behind the box in place of the project, e.g. onboarding's progress. */
  tab?: React.ReactNode
  /** The message being replied to, shown in the box above what you write. */
  quote?: React.ReactNode
  /** Which message `quote` is, so the box takes focus each time a new one is chosen. */
  quoteId?: string
}) {
  const [value, setValue] = useState(initial)
  const [voice, setVoice] = useState<'dictate' | 'voice' | null>(null)
  const [muted, setMuted] = useState(false)
  const min = lifted ? FIELD_MIN_HOME : FIELD_MIN
  /** The agent's model until this composer picks another. */
  const [picked, setModel] = useState<string | null>(null)
  const model = picked ?? defaultModel ?? models[0]
  const field = useRef<HTMLTextAreaElement>(null)
  const canSend = value.trim().length > 0

  /* Choosing Reply puts you in the box, ready to write. */
  useEffect(() => {
    if (quoteId) field.current?.focus({ preventScroll: true })
  }, [quoteId])

  useEffect(() => {
    onChange?.(value)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])

  /* Ready to type in as soon as it opens, where that brings up no keyboard and nothing else is open. */
  useEffect(() => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return
    if (document.querySelector('[data-flyout], [role="dialog"][aria-modal="true"]:not([aria-label="Chats"])')) return
    field.current?.focus({ preventScroll: true })
  }, [])

  const listen = (mode: 'dictate' | 'voice') => {
    setMuted(false)
    setVoice(mode)
  }
  const quiet = (text = '') => {
    setVoice(null)
    if (text) setValue((v) => (v.trim() ? `${v.trim()} ${text}` : text))
    requestAnimationFrame(() => {
      const el = field.current
      el?.focus()
      el?.setSelectionRange(el.value.length, el.value.length)
    })
  }

  useEffect(() => {
    if (!draft) return
    setValue((v) => (v.trim() ? v : draft.text))
    const el = field.current
    /* After the text is in, so the caret lands at its end. */
    const raf = requestAnimationFrame(() => {
      el?.focus()
      el?.setSelectionRange(el.value.length, el.value.length)
    })
    return () => cancelAnimationFrame(raf)
  }, [draft])

  useLayoutEffect(() => {
    const el = field.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(Math.max(el.scrollHeight, min), FIELD_MAX)}px`
  }, [value, min])

  function send() {
    if (!canSend) return
    onSend(value.trim())
    setValue('')
    field.current?.focus()
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        send()
      }}
      onKeyDown={(e) => {
        if (e.key !== 'Escape' || !voice) return
        e.preventDefault()
        quiet()
      }}
      className="relative w-full"
    >
      <div className={`mx-[8px] items-start ${showProject || tab ? 'flex' : 'hidden'} h-[52px] rounded-t-[var(--radius-card)] bg-grey-50 px-[6px] pt-[5px]`}>
        {tab ?? (
        <>
        {SHOW_AGENT_CHOICE && onAgent && agents && (
          <>
            <MenuButton
              label={agent ? `Agent: ${agent.name}. Change agent` : 'Choose agent'}
              title="Choose agent"
              buttonClass="flex h-[30px] max-w-full cursor-pointer items-center gap-[8px] rounded-[var(--radius-pill)] px-[8px] text-sm font-medium text-grey-900 transition-colors hover:bg-grey-100 hover:text-grey-950"
              menuClass="bottom-[calc(100%+6px)] left-0 max-h-[320px] overflow-y-auto"
              items={[
                ...agents.map((a) => ({
                  label: a.name.split(' - ')[0],
                  icon: a.avatar ? <img src={a.avatar} alt="" className="size-[20px] rounded-[var(--radius-pill)] object-cover" /> : undefined,
                  selected: a.id === agent?.id,
                  onSelect: () => onAgent(a.id),
                })),
                { label: 'New agent with Buddy', icon: <Plus size={16} strokeWidth={STROKE} aria-hidden />, selected: !agent, onSelect: () => onAgent(undefined) },
              ]}
            >
              {agent?.avatar ? <img src={agent.avatar} alt="" className="size-[20px] shrink-0 rounded-[var(--radius-pill)] object-cover" /> : <TintIcon src={iconAgents} size={20} />}
              <span className="truncate">{agent ? agent.name.split(' - ')[0] : 'Choose Agent'}</span>
              <ChevronDown size={16} strokeWidth={STROKE} aria-hidden className="hidden shrink-0 text-grey-600 @md/main:block" />
            </MenuButton>
            <span aria-hidden className="mx-[6px] mt-[7px] h-[16px] w-px shrink-0 bg-rule-strong" />
          </>
        )}
        <MenuButton
          label={project ? `Project: ${project.name}. Change project` : 'Choose project'}
          title="Choose project"
          buttonClass="flex h-[30px] max-w-full cursor-pointer items-center gap-[8px] rounded-[var(--radius-pill)] px-[8px] text-sm font-medium text-grey-900 transition-colors hover:bg-grey-100 hover:text-grey-950"
          menuClass="bottom-[calc(100%+6px)] left-0"
          items={[
            ...(onProject
              ? [
                  ...projects.map((p) => ({ label: p.name, selected: p.id === project?.id, onSelect: () => onProject(p.id) })),
                  { label: 'No project', selected: !project, onSelect: () => onProject(undefined) },
                ]
              : [{ label: 'No project', selected: true, onSelect: () => {} }]),
            ...(onAssign ? [{ label: projects.length ? 'Assign projects' : 'Add a project', onSelect: onAssign }] : []),
          ]}
        >
          <FolderOpenDot size={18} strokeWidth={STROKE} aria-hidden className="shrink-0" />
          <span className="truncate">{project?.name ?? 'Choose Project'}</span>
          {/* What the project hands the agent, so filing a chat visibly means something. */}
          {project && (project.brief || project.files) && (
            <span className="hidden shrink-0 text-xs font-normal text-grey-500 @xl/main:inline">
              · {[project.brief && 'Brief', project.files && `${project.files} ${project.files === 1 ? 'file' : 'files'}`].filter(Boolean).join(' + ')}
            </span>
          )}
          <ChevronDown size={16} strokeWidth={STROKE} aria-hidden className="shrink-0 text-grey-600" />
        </MenuButton>
        </>
        )}
      </div>

      <div className={`relative flex flex-col gap-[12px] rounded-[var(--radius-chat)] bg-surface p-[14px] shadow-[var(--shadow-chat)] transition-shadow duration-200 focus-within:shadow-[var(--shadow-chat-focus)] hover:shadow-[var(--shadow-chat-focus)] ${showProject || tab ? '-mt-[12px]' : ''}`}>
        {quote}
        <textarea
          ref={field}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault()
              send()
            }
          }}
          rows={1}
          readOnly={!!voice}
          aria-label={`Message ${recipient}`}
          placeholder={voice ? (muted ? 'Microphone off' : 'Listening…') : placeholder}
          style={{ minHeight: min, maxHeight: FIELD_MAX }}
          className="block w-full resize-none overflow-y-auto bg-transparent pt-[6px] pr-[6px] pl-[6px] text-sm/[24px] text-grey-950 outline-none [scrollbar-width:thin] placeholder:text-grey-500"
        />
        {voice ? (
          <>
            <span role="status" className="sr-only">
              {muted ? 'Microphone off' : 'Listening'}
            </span>
            <VoiceBar mode={voice} muted={muted} onMute={() => setMuted((m) => !m)} onCancel={() => quiet()} onDone={() => quiet(DICTATED)} />
          </>
        ) : (
        <div className="flex h-[32px] items-center justify-between gap-[8px]">
          <div className="flex items-center gap-[4px]">
            <ToolButton icon={Plus} label="Attach files" />
            <ToolButton icon={SlidersHorizontal} label="Prompt settings" />
          </div>
          <div className="flex min-w-0 items-center gap-[4px]">
            <MenuButton
              label={`Model: ${model}. Change model`}
              title="Change model"
              buttonClass="flex h-[32px] min-w-0 cursor-pointer items-center gap-[4px] rounded-[var(--radius-xs)] px-[10px] text-sm text-grey-900 transition-colors hover:bg-grey-50 hover:text-grey-950"
              menuClass="bottom-[calc(100%+6px)] right-0"
              items={models.map((m) => ({ label: m, selected: m === model, onSelect: () => setModel(m) }))}
            >
              <span className="max-w-[120px] truncate @xl/main:max-w-[160px]">{model}</span>
              <ChevronDown size={14} strokeWidth={STROKE} aria-hidden className="shrink-0 text-grey-500" />
            </MenuButton>
            <ToolButton icon={Mic} label="Dictate" onClick={() => listen('dictate')} />
            {canSend ? (
              <button key="send" type="submit" aria-label="Send" title="Send" className={`composer-action flex size-[32px] shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-xs)] bg-grey-950 text-white transition-colors duration-150 hover:bg-grey-800 ${ring}`}>
                <ArrowUp size={20} strokeWidth={1.75} aria-hidden />
              </button>
            ) : busy && onStop ? (
              <button key="stop" type="button" onClick={onStop} aria-label="Stop" title="Stop" className={`composer-action flex size-[32px] shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-xs)] border border-solid border-rule-strong bg-surface text-grey-950 transition-colors duration-150 hover:bg-grey-50 ${ring}`}>
                <Square size={12} strokeWidth={0} fill="currentColor" aria-hidden />
              </button>
            ) : (
              <button key="voice" type="button" onClick={() => listen('voice')} aria-label="Use voice mode" title="Use voice mode" className={`composer-action flex size-[32px] shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-xs)] text-grey-800 transition-colors duration-150 hover:bg-grey-50 hover:text-grey-950 ${ring}`}>
                <AudioLines size={20} strokeWidth={STROKE} aria-hidden />
              </button>
            )}
          </div>
        </div>
        )}
      </div>
    </form>
  )
}
