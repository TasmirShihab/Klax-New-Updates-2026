import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useI18n } from '../../i18n'
import { BuddyPresence } from './BuddyPresence'
import { BuddyDialogue } from './BuddyDialogue'
import { useBuddyVoice } from './useBuddyVoice'
import type { BuddyBeat } from '../../lib/buddyScript'

/** How far above its dock's top edge Buddy floats. */
/* Measured from the glow, not the box. The halo is inset 5% and scaled 1.22
   with a 19px blur, so it reaches roughly 20px past the square's edge. The
   heading below adds its own half-leading above the caps, so the gap the eye
   reads is larger than this number — which is why it is this small. */
const DOCK_GAP = 8
/** The space between Buddy and the balloon it is speaking from. */
const BALLOON_GAP = 12

const BEAT_MS = 7000
/** Arrow-key step, for moving Buddy without a pointer. */
const NUDGE_PX = 24

type Placement = { x: number; y: number }

/**
 * Buddy's relationship to the composer.
 * - `roaming`  — walking the anchors, talking
 * - `diving`   — heading into the composer the user just clicked
 * - `inside`   — out of sight while the box lights up
 * - `landed`   — arrived: Buddy is now the composer's selected agent, and the
 *                floating layer has nothing left to draw
 */
export type BuddyPhase = 'roaming' | 'diving' | 'inside' | 'attached'

type BuddyFloatProps = {
  beats: BuddyBeat[]
  onAgentPick?: (agentName: string) => void
  phase?: BuddyPhase
  /** The composer, so Buddy knows which box it is diving into. */
  targetRef?: React.RefObject<HTMLElement | null>
  /**
   * The recipient control inside the box. Buddy dives toward this slot, so it
   * disappears into something rather than fading out mid-air.
   */
  slotRef?: React.RefObject<HTMLElement | null>
  /**
   * Buddy's home on this screen. It starts here and comes back here — the
   * character has a place it belongs rather than wandering the canvas, so the
   * user always knows where to look for it.
   */
  dockRef?: React.RefObject<HTMLElement | null>
  /**
   * Release Buddy from the box. With the attachment chip gone, the perched
   * Buddy is itself the affordance: clicking it sends it back out to hover.
   */
  onDetach?: () => void
  /**
   * Step the whole layer below the work. Set while a menu is open over the
   * composer: Buddy is presence, and presence does not cover a list someone is
   * choosing from.
   */
  behind?: boolean
}

/** Position plus whether it refers to Buddy's centre or its top-left corner. */
type Pose = { x: number; y: number; centred: boolean }

/**
 * Buddy floating over a screen, talking — and draggable.
 *
 * Position is applied as a `transform`, never as `left`/`top`: translation is
 * composited, while animating layout properties forces layout on every frame.
 * It is resolved in a layout effect rather than during render, because the
 * measurements come from refs and React does not re-render when a ref changes.
 */
export function BuddyFloat({
  beats,
  onAgentPick,
  phase = 'roaming',
  targetRef,
  slotRef,
  dockRef,
  onDetach,
  behind = false,
}: BuddyFloatProps) {
  const { t } = useI18n()
  const voice = useBuddyVoice()
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [dismissed, setDismissed] = useState(false)
  const [placement, setPlacement] = useState<Placement | null>(null)
  const [dragging, setDragging] = useState(false)
  const [pose, setPose] = useState<Pose | null>(null)
  /** Buddy's first placement is instant; only later moves are a walk. */
  const [settled, setSettled] = useState(false)
  const [measureTick, setMeasureTick] = useState(0)
  const userDriving = useRef(false)
  const fieldRef = useRef<HTMLDivElement>(null)
  const floatRef = useRef<HTMLDivElement>(null)
  const grabOffset = useRef({ x: 0, y: 0 })

  const beat = beats[index]

  /**
   * Where Buddy is comes from one place — the phase the composer owns. It used
   * to be derived twice: the float layer promoted a dismissed Buddy to
   * `attached` on its own, so Buddy could be sitting in the recipient seat
   * while the chip, reading the real phase, still showed it empty.
   *
   * Dismissing is now a fact about the speech, not about the character.
   * "Not now" closes the balloon and Buddy stays exactly where it was.
   */
  const effectivePhase: BuddyPhase = phase
  const roaming = effectivePhase === 'roaming'
  /** Only a roaming Buddy can be picked up; in the box it belongs to the box. */
  const grabbable = effectivePhase === 'roaming'
  /** Buddy only talks while it is walking around; at the box it listens. */
  const showBubble = roaming && !dismissed && Boolean(beat)
  const pinned = placement !== null

  // Buddy speaks each beat rather than the text appearing whole.
  useEffect(() => {
    if (!beat || !showBubble) return
    void voice.say(beat.text)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [beat?.id, showBubble])

  useEffect(() => {
    if (!roaming) return
    if (dismissed || paused || dragging || userDriving.current) return
    if (index >= beats.length - 1) return
    const timer = window.setTimeout(() => setIndex((i) => i + 1), BEAT_MS)
    return () => window.clearTimeout(timer)
  }, [index, paused, dragging, dismissed, roaming, beats.length])

  // Re-measure when the field or the composer changes size: the composer grows
  // and shrinks with its content, and a perched Buddy is measured against it.
  useEffect(() => {
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => setMeasureTick((tick) => tick + 1))
    if (fieldRef.current) observer.observe(fieldRef.current)
    if (targetRef?.current) observer.observe(targetRef.current)
    if (slotRef?.current) observer.observe(slotRef.current)
    if (dockRef?.current) observer.observe(dockRef.current)
    if (floatRef.current) observer.observe(floatRef.current)
    return () => observer.disconnect()
  }, [targetRef, slotRef, dockRef])

  useEffect(() => {
    function onResize() {
      setMeasureTick((tick) => tick + 1)
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  /**
   * Keep Buddy — and what Buddy is saying — inside the field.
   *
   * The balloon hangs off Buddy's left and is out of the layout flow, so it is
   * not part of the block being positioned: without reserving its width here,
   * dragging Buddy toward the left edge slides its speech off the screen.
   */
  const clamp = useCallback((next: Placement): Placement => {
    const field = fieldRef.current?.getBoundingClientRect()
    const self = floatRef.current?.getBoundingClientRect()
    if (!field || !self) return next

    // `offsetWidth`, not a measured rect: the balloon animates in with a
    // scale, and a rect taken mid-animation reports it narrower than it is —
    // which lets the clamp park Buddy a few pixels too far left.
    const balloon = floatRef.current?.querySelector<HTMLElement>('.buddy-balloon')
    const roomForSpeech = balloon ? balloon.offsetWidth + BALLOON_GAP : 0

    return {
      x: Math.min(
        Math.max(next.x, Math.min(roomForSpeech, Math.max(0, field.width - self.width))),
        Math.max(0, field.width - self.width),
      ),
      y: Math.min(Math.max(next.y, 0), Math.max(0, field.height - self.height)),
    }
  }, [])

  /**
   * Resolve where Buddy should be. This writes state from inside a layout
   * effect deliberately: the value can only come from measuring the field and
   * the composer, which is external state React cannot derive during render.
   * A layout effect runs after the DOM is current and before paint, so the
   * extra render costs no visible frame.
   */
  useLayoutEffect(() => {
    const field = fieldRef.current?.getBoundingClientRect()
    if (!field) return

    // A hand-placed Buddy outranks the anchors — if the user moved it, that is
    // where it stays. The dive is the exception: it has somewhere to be.
    if (placement && roaming) {
      setPose({ x: placement.x, y: placement.y, centred: false })
      return
    }

    if (!roaming) {
      const field2 = fieldRef.current?.getBoundingClientRect()
      const slot = slotRef?.current?.getBoundingClientRect()
      const target = targetRef?.current?.getBoundingClientRect()
      if (!field2) return

      // Attached: sitting on the box's top edge at the left, clear of the
      // field rather than tucked behind it — the same perch the reference
      // shows, mirrored to the left. The face is 56px inside a wrapper that
      // already offsets it by 6px, so 62px lifts it exactly to the edge and
      // the rest is the breathing gap. Clamped so a box near the top or left
      // of the field can never push Buddy out of view.
      if (effectivePhase === 'attached' && target) {
        setPose({
          x: Math.max(0, target.left - field2.left),
          y: Math.max(2, target.top - field2.top - 68),
          centred: false,
        })
        return
      }

      // Diving: head for the chip's slot if it is measurable, else the box
      // centre — Buddy has to disappear *into* something.
      const into = slot ?? target
      if (!into) return
      setPose({
        x: into.left - field2.left + into.width / 2 - 28,
        y: into.top - field2.top + into.height / 2 - 28,
        centred: false,
      })
      return
    }

    // Docked: Buddy centred over whatever it belongs above, floating just
    // clear of it. The balloon sits beside Buddy, so the block is far wider
    // than the character — position by where Buddy sits *inside* the block,
    // or the balloon drags the character off centre by half its own width.
    const dock = dockRef?.current?.getBoundingClientRect()
    const self = floatRef.current?.getBoundingClientRect()
    if (!dock || !self) return

    // The block is Buddy's own box now, so this is simply "centred over the
    // dock, floating clear of it" — and it no longer changes as Buddy speaks.
    setPose({
      x: dock.left - field.left + dock.width / 2 - self.width / 2,
      y: dock.top - field.top - self.height - DOCK_GAP,
      centred: false,
    })
  }, [effectivePhase, roaming, placement, targetRef, dockRef, measureTick])

  useLayoutEffect(() => {
    if (pose && !settled) setSettled(true)
  }, [pose, settled])

  function startDrag(event: React.PointerEvent) {
    const field = fieldRef.current?.getBoundingClientRect()
    const self = floatRef.current?.getBoundingClientRect()
    if (!field || !self) return

    grabOffset.current = { x: event.clientX - self.left, y: event.clientY - self.top }
    setPlacement({ x: self.left - field.left, y: self.top - field.top })
    setDragging(true)
    userDriving.current = true
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function onDrag(event: React.PointerEvent) {
    if (!dragging) return
    const field = fieldRef.current?.getBoundingClientRect()
    if (!field) return
    setPlacement(
      clamp({
        x: event.clientX - field.left - grabOffset.current.x,
        y: event.clientY - field.top - grabOffset.current.y,
      }),
    )
  }

  function endDrag(event: React.PointerEvent) {
    if (!dragging) return
    setDragging(false)
    event.currentTarget.releasePointerCapture(event.pointerId)
  }

  /** Let go of the hand-placed position so Buddy glides home. */
  const returnToDock = useCallback(() => setPlacement(null), [])

  function nudge(event: React.KeyboardEvent) {
    const deltas: Record<string, Placement> = {
      ArrowUp: { x: 0, y: -NUDGE_PX },
      ArrowDown: { x: 0, y: NUDGE_PX },
      ArrowLeft: { x: -NUDGE_PX, y: 0 },
      ArrowRight: { x: NUDGE_PX, y: 0 },
    }
    const delta = deltas[event.key]
    if (!delta) return
    event.preventDefault()

    const field = fieldRef.current?.getBoundingClientRect()
    const self = floatRef.current?.getBoundingClientRect()
    if (!field || !self) return

    const from = placement ?? { x: self.left - field.left, y: self.top - field.top }
    userDriving.current = true
    setPlacement(clamp({ x: from.x + delta.x, y: from.y + delta.y }))
  }

  // Keep a hand-placed Buddy inside the field when the window changes size.
  // The current placement is read through the updater, so this effect needs no
  // dependency on it — and does nothing at all when Buddy is not hand-placed.
  useEffect(() => {
    setPlacement((current) => (current ? clamp(current) : current))
  }, [measureTick, clamp])


  const transform = pose
    ? pose.centred
      ? `translate3d(calc(${pose.x}px - 50%), calc(${pose.y}px - 50%), 0)`
      : `translate3d(${pose.x}px, ${pose.y}px, 0)`
    : undefined

  return (
    <div
      ref={fieldRef}
      /* z-20 puts Buddy over the work rather than under it. The layer itself
         is pointer-transparent, so being on top costs no clicks — only
         Buddy's own controls opt back in. `behind` drops it under the column
         while a menu is open there, which is the one case where "over the
         work" would mean "over what the user is reading". */
      className={`pointer-events-none absolute inset-0 overflow-hidden ${
        behind ? 'z-0' : 'z-20'
      }`}
    >
      <div
        ref={floatRef}
        className={`buddy-float absolute top-0 left-0 ${
          settled ? '' : 'buddy-float--instant'
        } ${dragging ? 'buddy-float--dragging' : ''} ${
          pinned && grabbable ? 'buddy-float--pinned' : ''
        }`}
        style={{ transform, visibility: pose ? undefined : 'hidden' }}
      >
        {/* Position lives on the wrapper, character animation on the body, so
            the two never fight over `transform`. */}
        <div
          /* The balloon is positioned against Buddy rather than laid out
             beside it. As a flex sibling every character it gained pushed
             Buddy sideways, and the dock then re-centred him — the two fought
             for the whole length of a sentence. Out of flow, Buddy holds
             still and the balloon grows leftward on its own. */
          className={`buddy-body buddy-body--${effectivePhase}`}
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
        >
          {showBubble && beat ? (
            <div className="buddy-body__balloon pointer-events-auto">
              <BuddyDialogue
                line={voice.line}
                talking={voice.talking}
                size="compact"
                tail="right"
              >
                {beat.agent ? (
                  <button
                    type="button"
                    onClick={() => {
                      userDriving.current = true
                      onAgentPick?.(beat.agent!.name)
                    }}
                    className="mt-[12px] cursor-pointer rounded-[var(--radius-pill)] border border-solid border-grey-950 bg-brand-300 px-[16px] py-[7px] text-sm/[var(--leading-relaxed)] font-medium text-grey-950 transition-colors duration-300 hover:bg-grey-950 hover:text-brand-300"
                  >
                    {beat.agent.action}
                  </button>
                ) : null}

                {/* The dots keep a 28px hit area around a 5px mark, so the
                    row's own box is far taller than what it draws. Negative
                    margins let that padding overflow the balloon's, which is
                    what makes the space above and below the marks match. */}
                <div className="mt-[2px] -mb-[15px] flex items-center justify-between gap-[12px]">
                  <div className="flex items-center">
                    {beats.map((item, itemIndex) => {
                      const current = itemIndex === index
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            userDriving.current = true
                            setIndex(itemIndex)
                          }}
                          aria-label={t('buddy.goToMessage', {
                            index: itemIndex + 1,
                            total: beats.length,
                          })}
                          aria-current={current || undefined}
                          className="group flex size-[28px] shrink-0 cursor-pointer items-center justify-center"
                        >
                          {/* 28px target around a 5px mark: the hit area is
                              padding, not paint, so the dots stay dots. */}
                          <span
                            className={`h-[5px] rounded-[var(--radius-pill)] transition-all duration-300 ${
                              current
                                ? 'w-[16px] bg-grey-950'
                                : 'w-[5px] bg-grey-200 group-hover:bg-grey-500'
                            }`}
                          />
                        </button>
                      )
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setDismissed(true)
                    }}
                    className="flex min-h-[28px] cursor-pointer items-center rounded-[var(--radius-control)] px-[4px] text-sm/[var(--leading-relaxed)] text-grey-500 transition-colors hover:text-grey-900"
                  >
                    {t('buddy.notNow')}
                  </button>
                </div>
              </BuddyDialogue>
            </div>
          ) : null}

          <button
            type="button"
            disabled={effectivePhase === 'diving' || effectivePhase === 'inside'}
            onClick={() => {
              if (effectivePhase === 'attached') {
                onDetach?.()
                returnToDock()
              }
            }}
            onPointerDown={startDrag}
            onPointerMove={onDrag}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onKeyDown={nudge}
            aria-label={effectivePhase === 'attached' ? t('buddy.detach') : t('buddy.move')}
            title={effectivePhase === 'attached' ? t('buddy.detach') : t('buddy.move')}
            className={`pointer-events-auto touch-none rounded-[var(--radius-pill)] ${
              dragging ? 'cursor-grabbing' : grabbable ? 'cursor-grab' : 'cursor-default'
            }`}
          >
            <BuddyPresence size="compact" talking={voice.talking} energy={voice.energy} />
          </button>
        </div>
      </div>

      {/* Buddy's speech reaches assistive tech as one calm live region. */}
      {showBubble && beat ? (
        <p className="sr-only" role="status" aria-live="polite">
          {voice.talking ? '' : t('buddy.says', { text: voice.line })}
        </p>
      ) : null}
    </div>
  )
}
