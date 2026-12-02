import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { createPortal } from 'react-dom'
import { BuddyFace } from '../buddy'
import { ring } from '../chat/Menu'
import { arrive, cardSpot, setHomeSpot } from '../../lib/buddyFlight'

const EDGE = 12
const GAP = 14
/** One arrow-key press. */
const STEP = 24
const HEADER = 72
/** A press that moves less than this is not a drag. */
const SLOP = 4
/** One letter of what Buddy says, as it says it. */
const LETTER_MS = 28

const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

type Point = { x: number; y: number }

/**
 * Buddy on the home page. It starts in its place above the greeting and can be
 * dragged (or moved with the arrow keys) anywhere on the screen; its message
 * comes along, on whichever side has room. Double-click puts it back. It is
 * drawn over the page rather than in it, so the page's scrolling and edges
 * never cut it off; the gap left in the page keeps the layout as it was.
 * While Buddy is `elsewhere`, on the sidebar's work cards, its place is kept
 * empty, and it flies back to it.
 */
export function FloatingBuddy({ message, elsewhere = false }: { message: string; elsewhere?: boolean }) {
  const place = useRef<HTMLDivElement>(null)
  const face = useRef<HTMLButtonElement>(null)
  /** Where its place in the page is now. */
  const [home, setHome] = useState<Point | null>(null)
  /** Where it was moved to; null while it is in its place. */
  const [moved, setMoved] = useState<Point | null>(null)
  const [dragging, setDragging] = useState(false)
  const [view, setView] = useState({ w: window.innerWidth, h: window.innerHeight })
  const grab = useRef<{ dx: number; dy: number; from: Point; drag: boolean } | null>(null)
  const size = view.w < 640 ? 48 : 72

  const clamp = useCallback(
    (p: Point): Point => ({
      x: Math.max(EDGE, Math.min(p.x, window.innerWidth - size - EDGE)),
      y: Math.max(EDGE, Math.min(p.y, window.innerHeight - size - EDGE)),
    }),
    [size],
  )

  /* Follow its place in the page while it is in it, and stay on screen when the window changes. */
  useLayoutEffect(() => {
    const el = place.current
    if (!el) return
    const measure = () => {
      const r = el.getBoundingClientRect()
      /* From where the page rests: on a phone it may be slid over, and Buddy with it. */
      const page = el.closest('main')
      setHome({ x: page ? r.left - page.getBoundingClientRect().left + page.offsetLeft : r.left, y: r.top })
    }
    const onResize = () => {
      setView({ w: window.innerWidth, h: window.innerHeight })
      measure()
      setMoved((p) => p && clamp(p))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    if (el.parentElement) ro.observe(el.parentElement)
    window.addEventListener('resize', onResize)
    document.addEventListener('scroll', measure, true)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', onResize)
      document.removeEventListener('scroll', measure, true)
    }
  }, [clamp])

  const at = moved ?? home
  /** Its place has scrolled up under the header: gone with it, unless it was moved out of there. */
  const away = elsewhere || (!moved && !!home && home.y < HEADER - size / 2)

  useEffect(() => () => setHomeSpot(null), [])

  /* Buddy says its line whenever it is back in its place: on arrival, and
     again after flying home from the sidebar's cards, once it has landed. */
  const [said, setSaid] = useState(0)
  const [saying, setSaying] = useState(false)
  useLayoutEffect(() => {
    setSaying(false)
    setSaid(0)
    if (elsewhere) return
    let on = true
    const start = () => on && setSaying(true)
    const from = cardSpot()
    if (from && face.current) void arrive(face.current, from).then(start)
    else start()
    return () => {
      on = false
    }
  }, [elsewhere])
  useEffect(() => {
    if (!saying) return
    if (still()) return setSaid(message.length)
    const t = window.setInterval(() => setSaid((n) => Math.min(n + 1, message.length)), LETTER_MS)
    return () => clearInterval(t)
  }, [saying, message])
  const talking = saying && said < message.length

  function onPointerDown(e: PointerEvent<HTMLButtonElement>) {
    if (e.button !== 0 || !at) return
    e.currentTarget.setPointerCapture(e.pointerId)
    grab.current = { dx: e.clientX - at.x, dy: e.clientY - at.y, from: { x: e.clientX, y: e.clientY }, drag: false }
  }
  function onPointerMove(e: PointerEvent) {
    const g = grab.current
    if (!g) return
    if (!g.drag && Math.hypot(e.clientX - g.from.x, e.clientY - g.from.y) < SLOP) return
    g.drag = true
    setDragging(true)
    setMoved(clamp({ x: e.clientX - g.dx, y: e.clientY - g.dy }))
  }
  function onPointerUp() {
    grab.current = null
    setDragging(false)
  }
  function onKeyDown(e: KeyboardEvent) {
    const by = { ArrowLeft: [-STEP, 0], ArrowRight: [STEP, 0], ArrowUp: [0, -STEP], ArrowDown: [0, STEP] }[e.key]
    if (e.key === 'Home') setMoved(null)
    else if (by && at) setMoved(clamp({ x: at.x + by[0], y: at.y + by[1] }))
    else return
    e.preventDefault()
  }

  useEffect(() => () => void (grab.current = null), [])

  /* The message goes where there is more room for it. */
  const rightRoom = at ? view.w - at.x - size - GAP - EDGE : 0
  const leftRoom = at ? at.x - GAP - EDGE : 0
  const onRight = rightRoom >= 220 || rightRoom >= leftRoom
  const bubbleWidth = Math.min(290, onRight ? rightRoom : leftRoom)

  return (
    <>
      <div ref={place} aria-hidden style={{ height: size }} className="w-full" />
      {at &&
        createPortal(
          <div className="fixed top-0 left-0 z-30 max-[559px]:[translate:var(--page-shift,0px)_0] max-[559px]:transition-[translate] max-[559px]:duration-300 max-[559px]:ease-[var(--ease-out-expo)] motion-reduce:transition-none">
          <div style={{ transform: `translate(${at.x}px, ${at.y}px)`, width: size, height: size }} inert={away} className={`absolute top-0 left-0 ${away ? (elsewhere ? 'invisible' : 'opacity-0') : ''} ${dragging || !moved ? '' : 'transition-transform duration-150 ease-[var(--ease-out-expo)] motion-reduce:transition-none'}`}>
            <button
              ref={(el) => {
                face.current = el
                setHomeSpot(el)
              }}
              type="button"
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              onDoubleClick={() => setMoved(null)}
              onKeyDown={onKeyDown}
              aria-label={`Buddy. ${message} Drag or use the arrow keys to move Buddy; Home puts it back.`}
              title="Drag to move. Double-click to put back."
              className={`touch-none rounded-[var(--radius-pill)] select-none ${dragging ? 'cursor-grabbing' : 'cursor-grab'} ${ring}`}
            >
              <span className={`block transition-transform duration-200 ease-[var(--ease-out-expo)] motion-reduce:transition-none ${dragging ? 'scale-105' : ''}`}>
                <BuddyFace size={size} mood={talking ? 'speaking' : 'idle'} />
              </span>
            </button>
            {said > 0 && (
            <p
              key={String(elsewhere)}
              aria-hidden
              style={{ maxWidth: bubbleWidth, width: 'max-content', [onRight ? 'left' : 'right']: size + GAP }}
              className="step-in pointer-events-none absolute top-1/2 -translate-y-1/2 rounded-[var(--radius-card)] border border-solid border-rule bg-brand-50 px-[14px] py-[10px] text-xs/[var(--leading-relaxed)] font-medium text-grey-950"
            >
              {/* Only what has been said so far: the balloon grows with the words, wider and then taller. */}
              {message.slice(0, said)}
            </p>
            )}
          </div>
          </div>,
          document.body,
        )}
    </>
  )
}
