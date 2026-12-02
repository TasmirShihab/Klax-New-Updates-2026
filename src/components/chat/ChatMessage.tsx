import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Info, Play, Square, ThumbsDown, ThumbsUp } from 'lucide-react'
import { ring, useDismissable } from './Menu'
import { BuddyFace } from '../buddy'
import type { Rich } from '../../lib/agentChat'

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
 * An agent's turn: avatar and name on one line, the reply indented under the
 * name so a long thread reads as one column per speaker.
 */
export function AgentMessage({ name, avatar, children, actions }: { name: string; /** Absent for Buddy, who is drawn as itself. */ avatar?: string; children: ReactNode; actions?: ReactNode }) {
  return (
    <article aria-label={`${name} says`} className="flex flex-col gap-[6px]">
      <header className="flex items-center gap-[10px]">
        {avatar ? <img src={avatar} alt="" width={34} height={34} className="size-[34px] shrink-0 rounded-[var(--radius-pill)]" /> : <BuddyFace size="sm" className="mx-[3px]" />}
        <h3 className="text-sm/[var(--leading-relaxed)] font-medium text-grey-950">{name}</h3>
      </header>
      <div className="flex min-w-0 flex-col gap-[8px] @xl/main:pl-[44px]">
        {children}
        {actions}
      </div>
    </article>
  )
}

export function UserMessage({ text }: { text: string }) {
  return (
    <article aria-label="You said" className="flex justify-end">
      <p className="max-w-[min(85%,560px)] rounded-[var(--radius-field)] bg-grey-50 px-[16px] py-[12px] text-sm/[var(--leading-relaxed)] break-words whitespace-pre-wrap text-grey-950">{text}</p>
    </article>
  )
}

const actionBtn = `flex size-[32px] cursor-pointer items-center justify-center rounded-[var(--radius-pill)] transition-colors duration-150 ${ring}`

/**
 * Feedback, read aloud and details for one reply. Up and down are one choice,
 * so picking one clears the other and picking it again clears it.
 */
export function MessageActions({ speech, details }: { speech: string; details: string }) {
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
      <button type="button" aria-label="Good response" title="Good response" aria-pressed={vote === 'up'} onClick={() => setVote((v) => (v === 'up' ? null : 'up'))} className={`${actionBtn} ${tone(vote === 'up')}`}>
        <ThumbsUp size={18} strokeWidth={STROKE} aria-hidden fill={vote === 'up' ? 'currentColor' : 'none'} fillOpacity={0.15} />
      </button>
      <button type="button" aria-label="Bad response" title="Bad response" aria-pressed={vote === 'down'} onClick={() => setVote((v) => (v === 'down' ? null : 'down'))} className={`${actionBtn} ${tone(vote === 'down')}`}>
        <ThumbsDown size={18} strokeWidth={STROKE} aria-hidden fill={vote === 'down' ? 'currentColor' : 'none'} fillOpacity={0.15} />
      </button>
      <button type="button" aria-label={speaking ? 'Stop reading' : 'Read aloud'} title={canSpeak ? (speaking ? 'Stop reading' : 'Read aloud') : 'Reading aloud is not supported in this browser'} aria-pressed={speaking} disabled={!canSpeak} onClick={toggleSpeech} className={`${actionBtn} ${tone(speaking)} disabled:cursor-not-allowed disabled:opacity-40`}>
        {speaking ? <Square size={14} strokeWidth={STROKE} aria-hidden fill="currentColor" /> : <Play size={18} strokeWidth={STROKE} aria-hidden />}
      </button>
      <div ref={infoRoot} className="relative">
        <button ref={infoTrigger} type="button" aria-label="Reply details" title="Reply details" aria-expanded={infoOpen} onClick={() => setInfoOpen((o) => !o)} className={`${actionBtn} ${tone(infoOpen)}`}>
          <Info size={18} strokeWidth={STROKE} aria-hidden />
        </button>
        {infoOpen && (
          <p role="status" className="menu-pop absolute bottom-[calc(100%+6px)] left-0 z-30 w-max max-w-[260px] rounded-[var(--radius-control)] border border-solid border-rule bg-surface px-[12px] py-[8px] text-xs/[var(--leading-snug)] text-grey-600 shadow-[var(--shadow-lifted)]">
            {details}
          </p>
        )}
      </div>
      {vote && (
        <span role="status" className="ml-[6px] text-xs text-grey-500">
          Thanks for the feedback
        </span>
      )}
    </div>
  )
}
