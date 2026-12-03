import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Copy, Ellipsis, FileImage, FileSpreadsheet, FileText, FileType2, Info, Pin, PinOff, Play, Reply, Smile, Square, ThumbsDown, ThumbsUp, Trash2, Undo2, Volume2, X } from 'lucide-react'
import { MenuButton, ring, useDismissable } from './Menu'
import type { Rich } from '../../lib/agentChat'
import { fileKind, previewOf } from '../../lib/files'

const STROKE = 1.6

/** Renders a run of text, with the emphasised words in the medium weight. */
export function RichText({ parts }: { parts: Rich }) {
  return (
    <>
      {parts.map((part, i) => (typeof part === 'string' ? <span key={i}>{part}</span> : <strong key={i} className="font-medium text-grey-950">{part.strong}</strong>))}
    </>
  )
}

/** Plain text of a message, for reading aloud. */
export const plain = (rows: Rich[]) => rows.map((r) => r.map((p) => (typeof p === 'string' ? p : p.strong)).join('')).join('\n')

/**
 * An agent's turn, as in a messenger: a light grey bubble on the left, no
 * avatar or name (the header says who this is). Its tools (react, reply, more)
 * come up beside it on hover or focus; a quote sits inside the bubble above the
 * text, and reactions hang from its lower edge. `tight` pulls it up to the turn
 * before it when the same speaker carries on. Cards that belong to the turn,
 * such as app requests, go in `below`, outside the bubble.
 */
export function AgentMessage({ id, name, children, actions, quote, reactions, tools, below, tight = false }: { id?: string; name: string; /** Kept for callers; the bubble shows no avatar. */ avatar?: string; children: ReactNode; actions?: ReactNode; quote?: ReactNode; reactions?: ReactNode; tools?: ReactNode; below?: ReactNode; tight?: boolean }) {
  return (
    <article id={id} aria-label={`${name} says`} className={`group/msg flex scroll-mt-[96px] flex-col items-start gap-[8px] ${tight ? '-mt-[10px]' : ''}`}>
      <div className="flex max-w-full items-start gap-[4px]">
        <div className={`relative max-w-[min(100%,620px)] min-w-0 rounded-[var(--radius-field)] bg-grey-50 px-[14px] py-[10px] text-sm/[var(--leading-relaxed)] text-grey-950 ${reactions ? 'mb-[14px]' : ''}`}>
          {quote && <div className="mb-[8px]">{quote}</div>}
          {children}
          {reactions && <div className="absolute -bottom-[18px] left-[10px]">{reactions}</div>}
        </div>
        {tools && <div className={toolsClass}>{tools}</div>}
      </div>
      {below}
      {actions}
    </article>
  )
}

const toolsClass = 'mt-[4px] flex shrink-0 items-center opacity-0 transition-opacity duration-150 group-hover/msg:opacity-100 group-focus-within/msg:opacity-100 has-[[aria-expanded=true]]:opacity-100 [@media(hover:none)]:opacity-100'

/**
 * Your turn: a pill on the right, in the colour of the agent you are talking
 * to (--color-you, deepened so white text stays readable). Its tools come up on its left on hover
 * or focus; a quote sits inside it, above what you wrote, and reactions hang
 * from its lower edge.
 */
export function UserMessage({ id, text, quote, reactions, tools, files, tight = false }: { id?: string; text: string; quote?: ReactNode; reactions?: ReactNode; tools?: ReactNode; files?: string[]; tight?: boolean }) {
  return (
    <article id={id} aria-label="You said" className={`group/msg flex scroll-mt-[96px] items-start justify-end gap-[4px] ${tight ? '-mt-[10px]' : ''}`}>
      {tools && <div className={toolsClass}>{tools}</div>}
      <div className={`flex max-w-[min(85%,560px)] min-w-0 flex-col items-end ${reactions ? 'pb-[14px]' : ''}`}>
        {files && <FileChips files={files} className="mb-[6px] justify-end" />}
        <div className="relative max-w-full rounded-[var(--radius-chat)] bg-[color-mix(in_srgb,var(--color-you)_85%,var(--color-black))] px-[14px] py-[8px]">
          {quote && <div className="mt-[2px] mb-[6px]">{quote}</div>}
          <p className="text-sm/[var(--leading-relaxed)] break-words whitespace-pre-wrap text-white">{text}</p>
          {reactions && <div className="absolute right-[10px] -bottom-[18px]">{reactions}</div>}
        </div>
      </div>
    </article>
  )
}

/** Files shared in a turn: an image as itself, any other file as a chip with its kind's icon. */
export function FileChips({ files, className = '' }: { files: string[]; className?: string }) {
  return (
    <ul aria-label="Files" className={`flex flex-wrap gap-[6px] ${className}`}>
      {files.map((f) => {
        const preview = previewOf(f)
        if (preview)
          return (
            <li key={f} className="w-[240px] max-w-full overflow-hidden rounded-[var(--radius-control)] border border-solid border-rule bg-surface">
              <img src={preview} alt={f} width={240} height={160} className="block aspect-[3/2] w-full object-cover" />
              <span className="flex h-[32px] items-center gap-[6px] px-[10px] text-xs text-grey-900">
                <FileIcon name={f} size={14} />
                <span className="truncate">{f}</span>
              </span>
            </li>
          )
        return (
          <li key={f} className="flex h-[36px] max-w-full items-center gap-[8px] rounded-[var(--radius-control)] border border-solid border-rule bg-surface pr-[12px] pl-[10px] text-sm text-grey-900">
            <FileIcon name={f} />
            <span className="truncate">{f}</span>
          </li>
        )
      })}
    </ul>
  )
}

/** The icon for a file's kind: image, PDF, spreadsheet or document. */
export function FileIcon({ name, size = 16 }: { name: string; size?: number }) {
  const Icon = { image: FileImage, pdf: FileText, sheet: FileSpreadsheet, doc: FileType2 }[fileKind(name)]
  return <Icon size={size} strokeWidth={STROKE} aria-hidden className="shrink-0 text-grey-500" />
}

/** The reactions anyone can put on a turn. */
export const REACTIONS: { emoji: string; name: string }[] = [
  { emoji: '👍', name: 'thumbs up' },
  { emoji: '👎', name: 'thumbs down' },
  { emoji: '❤️', name: 'heart' },
  { emoji: '😂', name: 'laughing' },
  { emoji: '🎉', name: 'party' },
  { emoji: '👀', name: 'eyes' },
]
const reactionName = (emoji: string) => REACTIONS.find((r) => r.emoji === emoji)?.name ?? emoji

/** Who reacted to a turn, and with what: one each, as in a messenger. */
export type Reaction = { you?: string; agent?: string }

/**
 * A turn this one answers: who said it and how it begins. Clicking it goes back
 * to it. `dark` is for inside your own (dark) bubble.
 */
export function Quote({ who, text, onJump, dark = false }: { who: string; text: string; onJump?: () => void; dark?: boolean }) {
  const body = (
    <>
      <span className={`block truncate text-xs/[var(--leading-snug)] font-medium ${dark ? 'text-white' : 'text-grey-950'}`}>{who}</span>
      <span className={`line-clamp-2 text-xs/[var(--leading-snug)] ${dark ? 'text-white/80' : 'text-grey-600'}`}>{text}</span>
    </>
  )
  const frame = `block w-full min-w-0 rounded-[var(--radius-xs)] px-[10px] py-[6px] text-left ${dark ? 'bg-black/20' : 'bg-grey-100'}`
  return onJump ? (
    <button type="button" onClick={onJump} title="Go to this message" aria-label={`Replying to ${who}: ${text}. Go to this message`} className={`${frame} cursor-pointer transition-opacity hover:opacity-80 ${ring}`}>
      {body}
    </button>
  ) : (
    <div className={frame}>{body}</div>
  )
}

/** The message being replied to, inside the message box: one line, with a way out. */
export function ReplyBar({ text, onClear }: { text: string; onClear: () => void }) {
  return (
    <div className="flex h-[40px] min-w-0 items-center gap-[10px] rounded-[var(--radius-field)] bg-grey-50 pr-[6px] pl-[12px] text-sm text-grey-900">
      <Reply size={18} strokeWidth={STROKE} aria-hidden className="shrink-0 text-grey-600" />
      <span className="min-w-0 flex-1 truncate" aria-label={`Replying to: ${text}`}>
        {text}
      </span>
      <button type="button" onClick={onClear} aria-label="Cancel reply" title="Cancel reply" className={`flex size-[28px] shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-pill)] text-grey-600 transition-colors hover:bg-grey-100 hover:text-grey-950 ${ring}`}>
        <X size={16} strokeWidth={STROKE} aria-hidden />
      </button>
    </div>
  )
}

/** The reactions on a turn. Yours can be taken back by clicking it. */
export function Reactions({ reaction, agentName, onUndo }: { reaction?: Reaction; agentName: string; onUndo: () => void }) {
  if (!reaction?.you && !reaction?.agent) return null
  const pill = 'flex h-[26px] items-center gap-[2px] rounded-[var(--radius-pill)] border border-solid border-rule bg-surface px-[7px] text-sm/none shadow-[var(--shadow-resting)]'
  return (
    <div className="flex items-center gap-[4px]">
      {reaction.agent && (
        <span className={pill} title={`${agentName} reacted with ${reactionName(reaction.agent)}`} aria-label={`${agentName} reacted with ${reactionName(reaction.agent)}`}>
          {reaction.agent}
        </span>
      )}
      {reaction.you && (
        <button type="button" onClick={onUndo} className={`${pill} cursor-pointer transition-colors hover:bg-grey-50 ${ring}`} title="Your reaction: click to remove" aria-label={`You reacted with ${reactionName(reaction.you)}. Remove your reaction`}>
          {reaction.you}
        </button>
      )}
    </div>
  )
}

/**
 * The tools beside a message: react (the emoji row opens under the smiley),
 * reply, and more (copy, read aloud, delete from here down, pin). Beside your
 * own messages they sit on the left, so the row opens to the right edge.
 */
export function MessageTools({
  who,
  mine,
  side = 'agent',
  pinned = false,
  speaking = false,
  onReact,
  onReply,
  onCopy,
  onSpeak,
  onDelete,
  onPin,
}: {
  who: string
  /** Your reaction on it, if any. */
  mine?: string
  side?: 'agent' | 'you'
  pinned?: boolean
  speaking?: boolean
  onReact: (emoji: string) => void
  onReply: () => void
  onCopy: () => void
  onSpeak: () => void
  onDelete: () => void
  onPin: () => void
}) {
  const { open, setOpen, root, trigger } = useDismissable()
  const tool = (on: boolean) => `${actionBtn} size-[28px] ${on ? 'bg-grey-100 text-grey-950' : 'text-grey-500 hover:bg-grey-50 hover:text-grey-950'}`
  const edge = side === 'you' ? 'right-0' : 'left-0'
  return (
    <div className="flex items-center gap-[2px]" role="group" aria-label={`Actions for ${who}`}>
      {/* Reactions are for what the agent says: you don't react to your own messages. */}
      {side === 'agent' && (
      <div ref={root} className="relative">
        <button ref={trigger} type="button" aria-label={`React to ${who}`} title="React" aria-expanded={open} onClick={() => setOpen((o) => !o)} className={tool(open)}>
          <Smile size={16} strokeWidth={STROKE} aria-hidden />
        </button>
        {open && (
          <div role="group" aria-label="Reactions" className={`menu-pop absolute top-[calc(100%+6px)] z-30 flex items-center gap-[2px] rounded-[var(--radius-pill)] bg-surface p-[6px] shadow-[var(--shadow-lifted)] ${edge}`}>
            {REACTIONS.map((r) => (
              <button
                key={r.emoji}
                type="button"
                aria-label={`React with ${r.name}`}
                aria-pressed={mine === r.emoji}
                title={r.name}
                onClick={() => {
                  onReact(r.emoji)
                  setOpen(false)
                  trigger.current?.focus()
                }}
                className={`flex size-[36px] cursor-pointer items-center justify-center rounded-[var(--radius-pill)] text-lg/none transition-transform duration-150 hover:scale-115 motion-reduce:transition-none ${mine === r.emoji ? 'bg-grey-100' : 'hover:bg-grey-50'} ${ring}`}
              >
                {r.emoji}
              </button>
            ))}
          </div>
        )}
      </div>
      )}
      <button type="button" aria-label={`Reply to ${who}`} title="Reply" onClick={onReply} className={tool(false)}>
        <Undo2 size={16} strokeWidth={STROKE} aria-hidden />
      </button>
      <MenuButton
        label={`More actions for ${who}`}
        title="More"
        buttonClass={tool(false)}
        menuClass={`top-[calc(100%+6px)] ${edge}`}
        items={[
          { label: 'Copy message', icon: <Copy size={16} strokeWidth={STROKE} aria-hidden />, onSelect: onCopy },
          { label: speaking ? 'Stop reading' : 'Read this aloud', icon: <Volume2 size={16} strokeWidth={STROKE} aria-hidden />, onSelect: onSpeak },
          { label: 'Delete from here down', icon: <Trash2 size={16} strokeWidth={STROKE} aria-hidden />, onSelect: onDelete },
          { label: pinned ? 'Unpin message' : 'Pin message', icon: pinned ? <PinOff size={16} strokeWidth={STROKE} aria-hidden /> : <Pin size={16} strokeWidth={STROKE} aria-hidden />, onSelect: onPin },
        ]}
      >
        <Ellipsis size={16} strokeWidth={STROKE} aria-hidden />
      </MenuButton>
    </div>
  )
}

const actionBtn = `flex cursor-pointer items-center justify-center rounded-[var(--radius-pill)] transition-colors duration-150 ${ring}`

/**
 * Feedback, read aloud and details for one reply. Up and down are one choice,
 * so picking one clears the other and picking it again clears it.
 */
export function MessageActions({ speech, details, children }: { speech: string; details: string; /** More tools at the end of the row: react and reply. */ children?: ReactNode }) {
  const [vote, setVote] = useState<'up' | 'down' | null>(null)
  const [speaking, setSpeaking] = useState(false)
  const { open: infoOpen, setOpen: setInfoOpen, root: infoRoot, trigger: infoTrigger } = useDismissable()
  const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window
  const utterance = useRef<SpeechSynthesisUtterance | null>(null)

  useEffect(() => () => {
    if (utterance.current) window.speechSynthesis.cancel()
  }, [])

  function toggleSpeech() {
    if (!canSpeak) return
    if (speaking) {
      window.speechSynthesis.cancel()
      setSpeaking(false)
      return
    }
    window.speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(speech)
    u.onend = u.onerror = () => setSpeaking(false)
    utterance.current = u
    window.speechSynthesis.speak(u)
    setSpeaking(true)
  }

  const tone = (on: boolean) => (on ? 'bg-grey-100 text-grey-950' : 'text-grey-500 hover:bg-grey-50 hover:text-grey-950')

  return (
    <div className="-ml-[6px] flex items-center gap-[2px]" role="group" aria-label="Reply actions">
      <button type="button" aria-label="Good response" title="Good response" aria-pressed={vote === 'up'} onClick={() => setVote((v) => (v === 'up' ? null : 'up'))} className={`${actionBtn} size-[32px] ${tone(vote === 'up')}`}>
        <ThumbsUp size={18} strokeWidth={STROKE} aria-hidden fill={vote === 'up' ? 'currentColor' : 'none'} fillOpacity={0.15} />
      </button>
      <button type="button" aria-label="Bad response" title="Bad response" aria-pressed={vote === 'down'} onClick={() => setVote((v) => (v === 'down' ? null : 'down'))} className={`${actionBtn} size-[32px] ${tone(vote === 'down')}`}>
        <ThumbsDown size={18} strokeWidth={STROKE} aria-hidden fill={vote === 'down' ? 'currentColor' : 'none'} fillOpacity={0.15} />
      </button>
      <button type="button" aria-label={speaking ? 'Stop reading' : 'Read aloud'} title={canSpeak ? (speaking ? 'Stop reading' : 'Read aloud') : 'Reading aloud is not supported in this browser'} aria-pressed={speaking} disabled={!canSpeak} onClick={toggleSpeech} className={`${actionBtn} size-[32px] ${tone(speaking)} disabled:cursor-not-allowed disabled:opacity-40`}>
        {speaking ? <Square size={14} strokeWidth={STROKE} aria-hidden fill="currentColor" /> : <Play size={18} strokeWidth={STROKE} aria-hidden />}
      </button>
      <div ref={infoRoot} className="relative">
        <button ref={infoTrigger} type="button" aria-label="Reply details" title="Reply details" aria-expanded={infoOpen} onClick={() => setInfoOpen((o) => !o)} className={`${actionBtn} size-[32px] ${tone(infoOpen)}`}>
          <Info size={18} strokeWidth={STROKE} aria-hidden />
        </button>
        {infoOpen && (
          <p role="status" className="menu-pop absolute bottom-[calc(100%+6px)] left-0 z-30 w-max max-w-[260px] rounded-[var(--radius-control)] border border-solid border-rule bg-surface px-[12px] py-[8px] text-xs/[var(--leading-snug)] text-grey-600 shadow-[var(--shadow-lifted)]">
            {details}
          </p>
        )}
      </div>
      {children}
      {vote && (
        <span role="status" className="ml-[6px] text-xs text-grey-500">
          Thanks for the feedback
        </span>
      )}
    </div>
  )
}
