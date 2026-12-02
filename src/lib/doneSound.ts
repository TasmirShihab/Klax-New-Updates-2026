import src from '../assets/sounds/agent-done.mp3'

/** Agents finishing together sound once. */
const GAP_MS = 500

let audio: HTMLAudioElement | null = null
let last = 0

/**
 * The sound of an agent finishing: two soft rising notes. Browsers only allow
 * it once the person has clicked or typed on the page; until then it stays
 * silent and the mark in the sidebar says it alone.
 */
export function playDone() {
  const now = Date.now()
  if (now - last < GAP_MS) return
  last = now
  audio ??= new Audio(src)
  audio.volume = 0.7
  audio.currentTime = 0
  audio.play().catch(() => {})
}
