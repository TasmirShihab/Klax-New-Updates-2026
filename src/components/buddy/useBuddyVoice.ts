import { useCallback, useRef, useState } from 'react'

/**
 * Buddy typing rather than pasting.
 *
 * Text arrives one grapheme at a time with a pause after punctuation, which is
 * what makes a line read as speech instead of as a value that appeared. Three
 * details matter:
 *
 * - **Graphemes, not code units.** `Intl.Segmenter` keeps emoji and combining
 *   marks whole; slicing a string by index would tear them apart mid-character.
 * - **A generation token.** Every new line invalidates the one being typed, so
 *   a fast answer cannot interleave with a slow one still printing.
 * - **Energy** decays on its own and is read by the animation frame, so the
 *   pressure waves swell while Buddy is mid-word without React re-rendering
 *   sixty times a second.
 */

const segment = (text: string): string[] =>
  typeof Intl.Segmenter === 'function'
    ? [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text)].map(
        (part) => part.segment,
      )
    : Array.from(text)

export type BuddyVoice = {
  /** What has been typed so far. */
  line: string
  /** True while characters are still arriving. */
  talking: boolean
  /** Type a line, replacing whatever was being said. */
  say: (text: string, options?: { speed?: number }) => Promise<void>
  /** Put a line up with no typing — for reduced motion, or a resumed state. */
  set: (text: string) => void
  /** Read by the animation frame; never triggers a render. */
  energy: React.RefObject<number>
}

export function useBuddyVoice(initial = ''): BuddyVoice {
  const [line, setLine] = useState(initial)
  const [talking, setTalking] = useState(false)
  const generation = useRef(0)
  const energy = useRef(0)

  const set = useCallback((text: string) => {
    generation.current += 1
    setLine(text)
    setTalking(false)
  }, [])

  const say = useCallback(async (text: string, options: { speed?: number } = {}) => {
    const token = ++generation.current
    const body = String(text ?? '')

    // Reduced motion gets the whole line at once. Typing is motion, and a
    // caret crawling across the screen is the thing the setting asks us not to
    // do — the words are the content, the animation is not.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setLine(body)
      setTalking(false)
      return
    }

    const characters = segment(body)

    setLine('')
    setTalking(true)

    for (const character of characters) {
      if (token !== generation.current) return
      setLine((current) => current + character)
      energy.current = Math.min(1, energy.current + 0.38)

      let delay = options.speed ?? 24 + Math.random() * 29
      if (/[,.!?;:]/.test(character)) delay += 145
      if (/\s/.test(character)) delay += 18
      await new Promise((resolve) => setTimeout(resolve, delay))
    }

    if (token === generation.current) setTalking(false)
  }, [])

  return { line, talking, say, set, energy }
}
