import { useCallback, useEffect, useRef } from 'react'
import { subscribeToPointer } from './pointerGaze'

/**
 * Buddy at full size, alive: drifting, blinking, watching the pointer, and
 * pushing pressure waves outward while it speaks.
 *
 * Everything here runs on one animation frame rather than as separate CSS
 * animations, because the parts are coupled — the ground shadow scales with the
 * drift that lifts the body, and the waves' opacity follows how much is being
 * said. Splitting them into independent timelines would let them disagree.
 *
 * Four behaviours, deliberately different in kind:
 *
 * - **Drift** interpolates between random poses with a smootherstep, so Buddy
 *   never arrives anywhere on a straight line.
 * - **Blink** is a discrete event on a random timer, with a 16% chance of a
 *   double, because a metronome blink reads as a loading indicator.
 * - **Gaze** is a critically damped spring solved exactly, so it accelerates
 *   and brakes identically at any frame rate and never overshoots.
 * - **Wiggle** is a one-off reaction, fired when Buddy starts speaking and
 *   occasionally while idle.
 *
 * The pointer position comes from the shared bus in `pointerGaze`, and is
 * converted into the SVG's own coordinates with `getScreenCTM`, so the gaze
 * stays correct while the whole character is being translated and rotated.
 */

/** The face's centre in its own viewBox, and how far the eyes may travel. */
const FACE_X = 815.683
const FACE_Y = 879.944
const GAZE_X = 32
const GAZE_Y = 23
/** Softens the centre so the eyes do not twitch when the pointer is close. */
const GAZE_SOFT = 65
const GAZE_SATURATION = 290

type BuddyPresenceProps = {
  /** True while Buddy is mid-sentence: swells the waves and holds attention. */
  talking?: boolean
  /** Read each frame. Rises as characters are typed and decays on its own. */
  energy?: React.RefObject<number>
  /**
   * `full` is the onboarding centrepiece; `compact` is the same character at
   * the size the app can afford beside real work. Everything else — drift,
   * blink, gaze, waves, glow — is identical, because it is the same Buddy.
   */
  size?: 'full' | 'compact'
  className?: string
}

/** Exact critically damped spring: same motion at any frame rate. */
function settle(
  position: number,
  velocity: number,
  target: number,
  dt: number,
  omega: number,
): [number, number] {
  const offset = position - target
  const impulse = velocity + omega * offset
  const decay = Math.exp(-omega * dt)
  return [target + (offset + impulse * dt) * decay, (velocity - omega * impulse * dt) * decay]
}

export function BuddyPresence({
  talking = false,
  energy,
  size = 'full',
  className = '',
}: BuddyPresenceProps) {
  const floatRef = useRef<HTMLDivElement>(null)
  const groundRef = useRef<HTMLDivElement>(null)
  const characterRef = useRef<HTMLDivElement>(null)
  const faceRef = useRef<SVGSVGElement>(null)
  const eyesRef = useRef<SVGGElement>(null)
  const ribbonsRef = useRef<(SVGPathElement | null)[]>([])
  const talkingRef = useRef(talking)

  talkingRef.current = talking

  const wiggle = useCallback(() => {
    const character = characterRef.current
    if (!character || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    for (const animation of character.getAnimations()) animation.cancel()

    const direction = Math.random() < 0.5 ? -1 : 1
    const angle = (2 + Math.random() * 3) * direction
    const bounce = 2 + Math.random() * 4

    character.animate(
      [
        { transform: 'translateY(0) rotate(0deg) scale(1)' },
        {
          transform: `translateY(${-bounce}px) rotate(${angle}deg) scale(1.015, 0.985)`,
          offset: 0.28,
        },
        {
          transform: `translateY(1px) rotate(${-angle * 0.55}deg) scale(0.993, 1.007)`,
          offset: 0.58,
        },
        { transform: `translateY(0) rotate(${angle * 0.18}deg) scale(1)`, offset: 0.8 },
        { transform: 'translateY(0) rotate(0deg) scale(1)' },
      ],
      { duration: 1100 + Math.random() * 850, easing: 'ease-in-out' },
    )
  }, [])

  // Buddy reacts when it starts speaking.
  useEffect(() => {
    if (talking) wiggle()
  }, [talking, wiggle])

  // Idle wiggles, far enough apart to read as fidgeting rather than a loop.
  useEffect(() => {
    let timer = 0
    const schedule = () => {
      timer = window.setTimeout(
        () => {
          if (!document.hidden && !talkingRef.current) wiggle()
          schedule()
        },
        5500 + Math.random() * 11000,
      )
    }
    schedule()
    return () => window.clearTimeout(timer)
  }, [wiggle])

  // Blink: a discrete event, sometimes twice.
  useEffect(() => {
    let timer = 0
    const blink = () => {
      const eyes = eyesRef.current?.querySelectorAll('ellipse')
      const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches

      if (eyes && !still && !document.hidden) {
        const duration = 150 + Math.random() * 80
        const frames = [
          { transform: 'scaleY(1)' },
          { transform: 'scaleY(0.08)', offset: 0.45 },
          { transform: 'scaleY(1)' },
        ]
        for (const eye of eyes) eye.animate(frames, { duration, easing: 'ease-in-out' })

        if (Math.random() < 0.16) {
          window.setTimeout(() => {
            if (document.hidden) return
            for (const eye of eyes) {
              eye.animate(
                [
                  { transform: 'scaleY(1)' },
                  { transform: 'scaleY(0.08)' },
                  { transform: 'scaleY(1)' },
                ],
                { duration: 180 },
              )
            }
          }, duration + 110)
        }
      }

      timer = window.setTimeout(blink, 2600 + Math.random() * 5500)
    }
    timer = window.setTimeout(blink, 1800 + Math.random() * 2200)
    return () => window.clearTimeout(timer)
  }, [])

  // Drift, gaze and the waves share one frame.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let pointer: { x: number; y: number } | null = null
    const unsubscribe = subscribeToPointer((position) => {
      pointer = position
    })
    const release = () => {
      pointer = null
    }
    window.addEventListener('blur', release)
    document.documentElement.addEventListener('pointerleave', release)

    let frame = 0
    let last = 0
    let driftFrom = [0, 0, 0]
    let driftTo = [3, -7, 0.8]
    let driftTime = 0
    let driftDuration = 4
    let gazeX = 0
    let gazeY = 0
    let velocityX = 0
    let velocityY = 0
    let level = 0
    let voiceTime = 0

    const target = (): [number, number] => {
      const matrix = faceRef.current?.getScreenCTM()
      if (!pointer || !matrix) return [0, 0]

      const point = new DOMPoint(pointer.x, pointer.y).matrixTransform(matrix.inverse())
      const dx = point.x - FACE_X
      const dy = point.y - FACE_Y
      const distance = Math.hypot(dx, dy)
      if (distance < 0.001) return [0, 0]

      const soft = distance * (1 - Math.exp(-distance / GAZE_SOFT))
      const amount = soft / Math.sqrt(soft * soft + GAZE_SATURATION * GAZE_SATURATION)
      return [(GAZE_X * dx * amount) / distance, (GAZE_Y * dy * amount) / distance]
    }

    const draw = (time: number) => {
      const dt = Math.min((time - last) / 1000 || 0.016, 0.05)
      last = time

      if (!document.hidden) {
        driftTime += dt
        if (driftTime >= driftDuration) {
          driftFrom = driftTo
          driftTo = [
            (Math.random() - 0.5) * 9,
            -2 - Math.random() * 9,
            (Math.random() - 0.5) * 3,
          ]
          driftTime = 0
          driftDuration = 3 + Math.random() * 3
        }
        const t = Math.min(1, driftTime / driftDuration)
        const ease = t * t * t * (t * (t * 6 - 15) + 10)
        const pose = driftFrom.map((from, index) => from + (driftTo[index] - from) * ease)

        if (floatRef.current) {
          floatRef.current.style.transform = `translate(${pose[0]}px, ${pose[1]}px) rotate(${pose[2]}deg)`
        }
        if (groundRef.current) {
          groundRef.current.style.transform = `scale(${1 + pose[1] * 0.015})`
        }

        const [targetX, targetY] = target()
        const omega = pointer ? 18 : 12
        ;[gazeX, velocityX] = settle(gazeX, velocityX, targetX, dt, omega)
        ;[gazeY, velocityY] = settle(gazeY, velocityY, targetY, dt, omega)
        eyesRef.current?.setAttribute(
          'transform',
          `translate(${gazeX.toFixed(2)} ${gazeY.toFixed(2)})`,
        )

        const current = energy?.current ?? 0
        if (energy) energy.current = current * Math.exp(-dt * 6)
        level += (Number(talkingRef.current) - level) * (1 - Math.exp(-dt * 5))
        voiceTime += dt * (0.48 + current * 0.08)

        ribbonsRef.current.forEach((path, index) => {
          if (!path) return
          const progress = (voiceTime + index / 3) % 1
          const envelope = Math.pow(Math.sin(Math.PI * progress), 1.6)
          const radius = 139 + progress * 48

          let d = ''
          for (let step = 0; step <= 120; step++) {
            const angle = (step / 120) * Math.PI * 2
            const contour =
              Math.sin(angle * 3 + time * 0.00065) * 1.7 + Math.cos(angle * 2 - time * 0.0004) * 1.1
            const r = radius + contour * (0.4 + current * 0.6)
            d += `${step ? 'L' : 'M'}${(200 + Math.cos(angle) * r).toFixed(2)},${(200 + Math.sin(angle) * r).toFixed(2)}`
          }
          path.setAttribute('d', `${d}Z`)
          path.setAttribute('stroke-width', (1.8 - progress * 0.95 + current * 0.35).toFixed(2))
          path.style.opacity = (level * envelope * (0.27 + current * 0.22)).toFixed(3)
        })
      }

      frame = requestAnimationFrame(draw)
    }

    frame = requestAnimationFrame(draw)

    return () => {
      cancelAnimationFrame(frame)
      unsubscribe()
      window.removeEventListener('blur', release)
      document.documentElement.removeEventListener('pointerleave', release)
    }
  }, [energy])

  return (
    <div className={`buddy-stage buddy-stage--${size} ${className}`}>
      <div ref={groundRef} className="buddy-stage__ground" />

      <div ref={floatRef} className="buddy-stage__float">
        {/* Closed pressure waves expanding from the body. */}
        <svg className="buddy-stage__waves" viewBox="0 0 400 400" aria-hidden>
          <defs>
            <radialGradient id="buddy-wave-ink">
              <stop offset=".65" stopColor="#d4e539" />
              <stop offset="1" stopColor="#a6b532" />
            </radialGradient>
            <filter id="buddy-wave-soft" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation=".65" />
            </filter>
          </defs>
          <g stroke="url(#buddy-wave-ink)" filter="url(#buddy-wave-soft)" fill="none">
            {[0, 1, 2].map((index) => (
              <path
                key={index}
                ref={(node) => {
                  ribbonsRef.current[index] = node
                }}
                strokeLinecap="round"
              />
            ))}
          </g>
        </svg>

        <div ref={characterRef} className="buddy-stage__character">
          <svg ref={faceRef} className="buddy-stage__face" viewBox="480 535 690 690" aria-hidden>
            <defs>
              <radialGradient
                id="buddy-presence-fill"
                cx="0"
                cy="0"
                r="1"
                gradientUnits="userSpaceOnUse"
                gradientTransform="translate(824.944 879.944) rotate(90) scale(261.944)"
              >
                <stop offset="0.66" stopColor="var(--color-brand-300)" />
                <stop offset="1" stopColor="white" stopOpacity="0.8" />
              </radialGradient>
            </defs>
            <circle cx="824.944" cy="879.944" r="261.944" fill="url(#buddy-presence-fill)" />
            <g ref={eyesRef}>
              <ellipse cx="892.414" cy="879.944" rx="38.3655" ry="52.918" fill="black" />
              <ellipse cx="738.952" cy="879.944" rx="38.3655" ry="52.918" fill="black" />
            </g>
          </svg>
        </div>
      </div>
    </div>
  )
}
