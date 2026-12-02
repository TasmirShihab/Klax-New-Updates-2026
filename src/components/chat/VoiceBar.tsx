import { Check, Mic, MicOff, X } from 'lucide-react'
import { ring } from './Menu'

const STROKE = 1.6
const BARS = 36

/**
 * The chat box's controls while it listens. Dictating: X throws it away, the
 * check puts the words in the box. Voice mode: the mic can be turned off, and X
 * ends the conversation. A prototype: nothing is recorded.
 */
export function VoiceBar({ mode, muted, onMute, onCancel, onDone }: { mode: 'dictate' | 'voice'; muted: boolean; onMute: () => void; onCancel: () => void; onDone: () => void }) {
  const button = `flex size-[32px] shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-xs)] transition-colors ${ring}`
  return (
    <div className="step-in flex h-[32px] items-center gap-[12px]">
      <button autoFocus type="button" onClick={onCancel} aria-label={mode === 'voice' ? 'End voice mode' : 'Cancel dictation'} title={mode === 'voice' ? 'End voice mode' : 'Cancel'} className={`${button} bg-grey-50 text-grey-950 hover:bg-grey-100`}>
        <X size={18} strokeWidth={STROKE} aria-hidden />
      </button>
      <span aria-hidden className="flex h-[24px] min-w-0 flex-1 items-center justify-between overflow-hidden text-grey-950">
        {Array.from({ length: BARS }, (_, i) => (
          <span key={i} style={{ animationDelay: `${-((i * i * 71 + i * 233) % 900)}ms` }} className={`h-full w-[2px] shrink-0 rounded-[var(--radius-pill)] bg-current ${muted ? 'scale-y-[0.1] opacity-40' : 'voice-bar'}`} />
        ))}
      </span>
      {mode === 'voice' ? (
        <button type="button" onClick={onMute} aria-pressed={muted} aria-label={muted ? 'Turn microphone on' : 'Turn microphone off'} title={muted ? 'Turn microphone on' : 'Turn microphone off'} className={`${button} ${muted ? 'bg-alert-tint text-alert' : 'bg-grey-950 text-white hover:bg-grey-800'}`}>
          {muted ? <MicOff size={18} strokeWidth={STROKE} aria-hidden /> : <Mic size={18} strokeWidth={STROKE} aria-hidden />}
        </button>
      ) : (
        <button type="button" onClick={onDone} aria-label="Use dictation" title="Done" className={`${button} bg-grey-950 text-white hover:bg-grey-800`}>
          <Check size={18} strokeWidth={STROKE} aria-hidden />
        </button>
      )}
    </div>
  )
}
