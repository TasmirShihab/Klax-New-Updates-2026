import { useEffect, useId, useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { subscribeToPointer } from './pointerGaze'

export type BuddyMood = 'idle' | 'speaking' | 'thinking'

const sizes = { sm: 28, md: 56, lg: 96, xl: 132, hero: 220 } as const

/**
 * How far the eyes travel, in the 172-unit viewBox. The eyes sit at x 44.7 and
 * 95.1 with rx 12.6 inside an 86-unit radius, so this is the room they have
 * before the outer eye touches the edge of the face.
 */
const GAZE_X = 11
const GAZE_Y = 8

/**
 * How far away the pointer has to be before the eyes are at full deflection.
 * Past this the gaze is pinned — Buddy tracks you across the room, it does not
 * strain harder the further you go.
 */
const GAZE_REACH = 420

type BuddyFaceProps = {
  mood?: BuddyMood
  /** A step, or an exact size in px. */
  size?: keyof typeof sizes | number
  className?: string
}

/**
 * Buddy's face, inline from the supplied buddy.svg so the eyes can act.
 *
 * The eyes follow the pointer and never blink. Tracking is GSAP rather than a
 * CSS transition because the target changes every pointer event: a transition
 * restarts from the current value on each change and reads as chasing, while
 * `quickTo` keeps one interpolation running and lands smoothly.
 *
 * This drives GSAP from a layout effect rather than through `useGSAP` from
 * `@gsap/react`: that hook throws "Invalid hook call" under this project's Vite
 * 8 (rolldown) pre-bundling, which resolves a second React for it. `gsap.context`
 * gives the same thing that hook is for — every tween created inside is reverted
 * on unmount, so StrictMode's double invoke leaves nothing behind.
 *
 * The pupils move as a group; mood is a static shape on the individual eyes.
 * Two separate properties on two separate elements, so the gaze and the mood
 * can never fight over one transform.
 *
 * The radial gradient is Buddy's own glow — no separate glow element needed.
 */
export function BuddyFace({ mood = 'idle', size = 'md', className = '' }: BuddyFaceProps) {
  const px = typeof size === 'number' ? size : sizes[size]
  /* One per face: a shared id resolves to the first on the page, and if that one is hidden the face loses its fill. */
  const gradientId = `buddy-glow-${useId()}`
  const rootRef = useRef<HTMLSpanElement>(null)
  const eyesRef = useRef<SVGGElement>(null)
  /** Set once the tweens exist; read by the pointer subscription. */
  const aim = useRef<((x: number, y: number) => void) | null>(null)

  useLayoutEffect(() => {
    const eyes = eyesRef.current
    if (!eyes) return

    const context = gsap.context(() => {
      // Someone who has asked for less motion still gets the gaze — it is a
      // direct response to their own pointer, not ambient movement — but it
      // arrives instantly instead of easing.
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const duration = reduced ? 0 : 0.5

      const toX = gsap.quickTo(eyes, 'x', { duration, ease: 'power3.out' })
      const toY = gsap.quickTo(eyes, 'y', { duration, ease: 'power3.out' })

      aim.current = (x, y) => {
        const box = rootRef.current?.getBoundingClientRect()
        if (!box) return

        const dx = x - (box.left + box.width / 2)
        const dy = y - (box.top + box.height / 2)

        // Normalised by distance rather than per-axis, so the gaze points at
        // the pointer instead of snapping to the corners of its range.
        const distance = Math.hypot(dx, dy) || 1
        const reach = Math.min(distance, GAZE_REACH) / GAZE_REACH

        toX((dx / distance) * GAZE_X * reach)
        toY((dy / distance) * GAZE_Y * reach)
      }
    }, rootRef)

    return () => {
      aim.current = null
      context.revert()
    }
  }, [])

  useEffect(() => subscribeToPointer(({ x, y }) => aim.current?.(x, y)), [])

  return (
    <span
      ref={rootRef}
      className={`buddy-face buddy-face--${mood} relative inline-flex shrink-0 ${className}`}
      style={{ width: px, height: px }}
    >
      <svg
        viewBox="0 0 172 172"
        width={px}
        height={px}
        aria-hidden
        className="buddy-face__svg block"
      >
        <defs>
          <radialGradient
            id={gradientId}
            cx="0"
            cy="0"
            r="1"
            gradientUnits="userSpaceOnUse"
            gradientTransform="translate(86 86) rotate(90) scale(86)"
          >
            <stop offset="0.66" stopColor="var(--color-brand-300)" />
            <stop offset="1" stopColor="white" stopOpacity="0.8" />
          </radialGradient>
        </defs>
        <circle cx="86" cy="86" r="86" fill={`url(#${gradientId})`} />
        <g ref={eyesRef} className="buddy-face__eyes">
          <ellipse className="buddy-face__eye" cx="44.7376" cy="86" rx="12.596" ry="17.3737" />
          <ellipse className="buddy-face__eye" cx="95.1214" cy="86" rx="12.596" ry="17.3737" />
        </g>
      </svg>
    </span>
  )
}
