import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ChevronDown, ChevronUp, Layers, X } from 'lucide-react'
import { BuddyFace } from '../buddy'
import { DoneMark } from './DoneMark'
import { WorkingLine } from './WorkingLine'
import { ring } from './Menu'
import { arrive, homeSpot, leaveCard } from '../../lib/buddyFlight'
import { DEFAULT_STEPS, type ChatAgent, type Thread } from '../../lib/agentChat'

const STROKE = 1.6
/** How far a card is dragged before letting go swaps it. */
const SWIPE = 36
/** The front card's slide away; the same as its transition below. */
const SLIDE_MS = 160
/** One letter of what Buddy says. */
const LETTER_MS = 16
/** One swap for a flick of the wheel or trackpad. */
const WHEEL_MS = 420

export type Work = { agent: ChatAgent; thread: Thread; done: boolean }

const sign = (items: Work[]) => items.map((w) => `${w.thread.id}${w.done ? '!' : ''}`).join()
const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Buddy, at the top of the cards. It flies in from the home page when it was
 * there, and gives a small hop with each new thing it says: higher when
 * something is done.
 */
function Perch({ here, fly, says, done, talking, onArrive }: { here: boolean; /** Comes from the home page; otherwise it pops up. */ fly: boolean; says: string; done: boolean; talking: boolean; onArrive: () => void }) {
  const ref = useRef<HTMLSpanElement>(null)
  const told = useRef(says)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el || !here) return
    let on = true
    void arrive(el, fly ? homeSpot() : undefined).then(() => on && onArrive())
    return () => {
      on = false
      leaveCard(el)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [here])

  useEffect(() => {
    if (told.current === says) return
    told.current = says
    if (still()) return
    const up = done ? -14 : -5
    ref.current?.firstElementChild?.animate([{ transform: 'none' }, { transform: `translateY(${up}px) rotate(${done ? -6 : -3}deg)`, offset: 0.35 }, { transform: 'translateY(0) scale(1.05, 0.94)', offset: 0.7 }, { transform: 'none' }], { duration: done ? 620 : 420, easing: 'ease-out' })
  }, [says, done])

  return (
    <span ref={ref} aria-hidden className="pointer-events-none absolute top-0 left-[10px] z-10 block size-[56px]">
      <span className="block">
        <BuddyFace size="md" mood={talking ? 'speaking' : 'idle'} />
      </span>
    </span>
  )
}

/**
 * What Buddy says, a letter at a time, in room already kept for all of it: who
 * and how it stands on one line, the chat on the next. A long name is cut
 * before what is being said about it.
 */
function Speech({ name, verb, title, start, onDone }: { name: string; verb: string; title: string; start: boolean; onDone: () => void }) {
  const all = name.length + verb.length + title.length
  const [n, setN] = useState(0)
  const finished = n >= all
  useEffect(() => {
    if (!start) return
    if (still()) return setN(all)
    const t = window.setInterval(() => setN((v) => Math.min(v + 1, all)), LETTER_MS)
    return () => clearInterval(t)
  }, [start, all])
  useEffect(() => {
    if (finished) onDone()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished])
  const part = (text: string, before: number) => {
    const shown = Math.max(0, n - before)
    return (
      <>
        {text.slice(0, shown)}
        <span className="opacity-0">{text.slice(shown)}</span>
      </>
    )
  }
  return (
    <span aria-hidden className="flex min-w-0 flex-col text-xs/[var(--leading-snug)]">
      <span className="flex min-w-0 pr-[24px] text-grey-900">
        <span className="truncate">{part(name, 0)}</span>
        <span className="shrink-0 whitespace-pre">{part(verb, name.length)}</span>
      </span>
      <span className="truncate font-medium text-grey-950">{part(title, name.length + verb.length)}</span>
    </span>
  )
}

/**
 * Buddy telling what is going on across every chat, above the account row: one
 * card a chat that is working, or done and not yet opened, stacked. While the
 * cards show, Buddy is here and not on the home page. Arrows, the arrow keys,
 * scrolling or a swipe go down to the next or back up. The X folds it all into
 * one line, or a floating icon on a phone, which sets Buddy free and brings it back. With nothing going on
 * there is nothing here.
 */
export function WorkStack({ items, hidden, here, fly, onHidden, onOpen }: { items: Work[]; hidden: boolean; /** This sidebar is the one on screen. */ here: boolean; fly: boolean; onHidden: (hidden: boolean) => void; onOpen: (thread: Thread, agent: ChatAgent) => void }) {
  const [order, setOrder] = useState(() => items.map((w) => w.thread.id))
  const [current, setCurrent] = useState(order[0] ?? '')
  const [known, setKnown] = useState(items)
  /** Being read or used: new work then waits its turn behind. */
  const [held, setHeld] = useState(false)

  /* Something started, finished or was opened. What is new comes to the front; the rest keep their places. */
  if (sign(known) !== sign(items)) {
    const ids = items.map((w) => w.thread.id)
    const fresh = items.filter((w) => !known.some((k) => k.thread.id === w.thread.id))
    const turned = items.filter((w) => w.done && known.some((k) => k.thread.id === w.thread.id && !k.done))
    const next = [...fresh.map((w) => w.thread.id), ...order.filter((id) => ids.includes(id))]
    const lead = (fresh[0] ?? turned[0])?.thread.id
    const gone = !next.includes(current)
    setKnown(items)
    setOrder(next)
    if (lead && (!held || gone)) setCurrent(lead)
    else if (gone) setCurrent(next[Math.min(Math.max(order.indexOf(current), 0), next.length - 1)] ?? '')
  }

  /** Which way the front card is leaving, and which way the one now in front came. */
  const [leaving, setLeaving] = useState<-1 | 0 | 1>(0)
  const [came, setCame] = useState<-1 | 1>(1)
  const [drag, setDrag] = useState(0)
  const start = useRef<{ y: number; id: number; moved: boolean } | null>(null)
  const wheeled = useRef(0)
  const timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])
  const card = useRef<HTMLDivElement>(null)
  const line = useRef<HTMLButtonElement>(null)
  const icon = useRef<HTMLButtonElement>(null)
  /** Buddy is in its place and can speak; `said` is the last thing it got to the end of. */
  const [landed, setLanded] = useState(false)
  const [said, setSaid] = useState('')

  const at = Math.max(order.indexOf(current), 0)
  const work = items.find((w) => w.thread.id === order[at]) ?? items[0]
  if (!work) return null

  const many = items.length > 1
  const going = items.filter((w) => !w.done).length
  const summary = [going > 0 && `${going} working`, items.length > going && `${items.length - going} done`].filter(Boolean).join(' · ')
  const name = work.agent.name.split(' - ')[0]
  const verb = work.done ? ' finished' : ' is busy with'
  const says = `${name}${verb} ${work.thread.title}`

  /** Down to the next card or back up: the front one leaves that way and the other follows it in. */
  const go = (by: -1 | 1) => {
    if (!many || leaving) return setDrag(0)
    setLeaving(by)
    setCame(by)
    timer.current = window.setTimeout(() => {
      setCurrent(order[(at + by + order.length) % order.length])
      setLeaving(0)
      setDrag(0)
    }, SLIDE_MS)
  }
  const hide = (value: boolean) => {
    onHidden(value)
    setHeld(false)
    setLanded(false)
    requestAnimationFrame(() => {
      if (!value) return card.current?.querySelector('button')?.focus()
      /* Only the one on screen takes it. */
      line.current?.focus()
      icon.current?.focus()
    })
  }

  if (hidden)
    return (
      <>
      <div className="shrink-0 px-[12px] pb-[8px] max-[559px]:hidden">
        <button
          ref={line}
          type="button"
          onClick={() => hide(false)}
          aria-label={`Show work in progress: ${summary}`}
          title="Show"
          className={`menu-pop flex h-[36px] w-full cursor-pointer items-center gap-[8px] rounded-[var(--radius-field)] border border-solid border-rule bg-surface px-[10px] text-left text-xs text-grey-900 shadow-[var(--shadow-resting)] transition-colors hover:bg-grey-50 ${ring}`}
        >
          <span className="figures flex min-w-0 flex-1 items-center gap-[10px]">
            {going > 0 && <span className="text-working">{going} working</span>}
            {items.length > going && (
              <span className="flex items-center gap-[6px] font-medium text-grey-950">
                <DoneMark />
                {items.length - going} done
              </span>
            )}
          </span>
          <ChevronUp size={14} strokeWidth={STROKE} aria-hidden className="shrink-0 text-grey-600" />
        </button>
      </div>

      {/* On a phone, an icon that takes no room: it floats over the end of the list. */}
      <div className="relative z-10 h-0 shrink-0 min-[560px]:hidden">
        <button
          ref={icon}
          type="button"
          onClick={() => hide(false)}
          aria-label={`Show work in progress: ${summary}`}
          title={`${summary}. Show`}
          className={`menu-pop absolute right-[14px] bottom-[12px] flex size-[44px] cursor-pointer items-center justify-center rounded-[var(--radius-pill)] border border-solid border-rule bg-brand-50 text-grey-950 shadow-[var(--shadow-lifted)] transition-colors hover:bg-surface ${ring}`}
        >
          {/* Turns while anything works. */}
          {going > 0 && <span aria-hidden className="absolute -inset-px animate-spin rounded-[var(--radius-pill)] border-2 border-solid border-transparent border-t-grey-950 motion-reduce:animate-none" />}
          <Layers size={18} strokeWidth={STROKE} aria-hidden />
          <span aria-hidden className="figures absolute -top-[4px] -right-[4px] min-w-[18px] rounded-[var(--radius-pill)] border-2 border-solid border-surface bg-grey-950 px-[4px] text-center text-[10px]/[14px] font-medium text-white">
            {items.length}
          </span>
          {items.length > going && <DoneMark className="absolute -right-[3px] -bottom-[3px] border-2 border-surface" />}
        </button>
      </div>
      </>
    )

  const arrow = `flex size-[28px] shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-pill)] text-grey-600 transition-colors hover:bg-grey-950/5 hover:text-grey-950 ${ring}`
  const edges = Math.min(items.length - 1, 2)
  const paper = 'rounded-[var(--radius-card)] border border-solid border-rule bg-brand-50'

  return (
    <section
      aria-label={`Work in progress, ${summary}`}
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setHeld(false)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowDown') go(1)
        else if (e.key === 'ArrowUp') go(-1)
        else return
        e.preventDefault()
      }}
      onWheel={(e) => {
        if (Math.abs(e.deltaY) < 8 || e.timeStamp - wheeled.current < WHEEL_MS) return
        wheeled.current = e.timeStamp
        go(e.deltaY > 0 ? 1 : -1)
      }}
      className="relative shrink-0 px-[12px]"
      style={{ paddingBottom: 8 + edges * 6 }}
    >
      {/* The list fades out before it reaches Buddy. */}
      <span aria-hidden className="pointer-events-none absolute inset-x-0 -top-[20px] h-[20px] bg-linear-to-t from-surface to-transparent" />
      <div className="relative pt-[62px]">
        <Perch here={here} fly={fly} says={says} done={work.done} talking={landed && said !== says} onArrive={() => setLanded(true)} />

        <div className="menu-pop relative">
          {/* The cards behind, as edges below. */}
          {edges > 1 && <span aria-hidden className={`absolute inset-x-[20px] -bottom-[12px] h-[40px] ${paper}`} />}
          {edges > 0 && <span aria-hidden className={`absolute inset-x-[10px] -bottom-[6px] h-[40px] ${paper}`} />}

          <div
            key={work.thread.id}
            ref={card}
            onPointerDown={(e) => {
              if (!many || leaving || e.button) return
              start.current = { y: e.clientY, id: e.pointerId, moved: false }
            }}
            onPointerMove={(e) => {
              const s = start.current
              if (!s || s.id !== e.pointerId) return
              const dy = e.clientY - s.y
              if (!s.moved && Math.abs(dy) > 6) {
                s.moved = true
                e.currentTarget.setPointerCapture(e.pointerId)
              }
              if (s.moved) setDrag(dy)
            }}
            onPointerUp={() => {
              const s = start.current
              if (!s?.moved) {
                start.current = null
                return
              }
              if (Math.abs(drag) >= SWIPE) go(drag > 0 ? 1 : -1)
              else setDrag(0)
              /* The click that ends a drag must not open the chat. */
              requestAnimationFrame(() => (start.current = null))
            }}
            onPointerCancel={() => {
              start.current = null
              setDrag(0)
            }}
            onClickCapture={(e) => {
              if (!start.current?.moved) return
              e.preventDefault()
              e.stopPropagation()
            }}
            onDragStart={(e) => e.preventDefault()}
            style={{
              ['--from' as string]: `${came * -18}px`,
              transform: leaving ? `translateY(${leaving * 34}px) scale(0.96)` : drag ? `translateY(${Math.max(-34, Math.min(34, drag * 0.5))}px)` : undefined,
              opacity: leaving ? 0 : undefined,
            }}
            className={`work-in relative touch-pan-x ${paper} shadow-[var(--shadow-lifted)] select-none ${drag && !leaving ? '' : 'transition-[transform,opacity] duration-[160ms] ease-out motion-reduce:transition-none'}`}
          >
            {/* Says the card is Buddy's: it points up to it. */}
            <span aria-hidden className="absolute -top-[6px] left-[32px] size-[11px] rotate-45 rounded-tl-[2px] border-t border-l border-solid border-rule bg-brand-50" />

            <button
              type="button"
              onClick={() => onOpen(work.thread, work.agent)}
              title={`Open ${work.thread.title}`}
              className={`relative flex w-full min-w-0 cursor-pointer items-center gap-[10px] rounded-[var(--radius-card)] py-[10px] pr-[12px] pl-[12px] text-left ${ring}`}
            >
              {work.agent.avatar ? <img src={work.agent.avatar} alt="" width={28} height={28} className="size-[28px] shrink-0 rounded-[var(--radius-pill)] object-cover" /> : <BuddyFace size="sm" />}
              <span className="min-w-0 flex-1">
                <span className="sr-only">Buddy: {says}</span>
                <Speech key={says} name={name} verb={verb} title={work.thread.title} start={landed} onDone={() => setSaid(says)} />
              </span>
            </button>
            <button type="button" onClick={() => hide(true)} aria-label="Hide work in progress" title="Hide" className={`absolute top-[6px] right-[6px] ${arrow}`}>
              <X size={14} strokeWidth={STROKE} aria-hidden />
            </button>

            <div className="flex h-[36px] items-center gap-[6px] border-t border-solid border-rule pr-[4px] pl-[12px] text-xs/[var(--leading-snug)]">
              <span className="min-w-0 flex-1">
                {work.done ? (
                  <span className="flex items-center gap-[6px] font-medium text-grey-950">
                    <DoneMark />
                    Done
                  </span>
                ) : (
                  <span aria-hidden>
                    {/* Two chats with one agent don't start on the same step. */}
                    <WorkingLine steps={work.agent.steps ?? DEFAULT_STEPS} from={work.agent.threads.filter((t) => items.some((w) => w.thread.id === t.id)).findIndex((t) => t.id === work.thread.id)} />
                  </span>
                )}
              </span>
              {many && (
                <span className="flex shrink-0 items-center">
                  <button type="button" onClick={() => go(-1)} aria-label="Previous" title="Previous" className={arrow}>
                    <ChevronUp size={14} strokeWidth={STROKE} aria-hidden />
                  </button>
                  <span className="figures min-w-[26px] text-center text-grey-600" aria-label={`${at + 1} of ${items.length}`}>
                    {at + 1}/{items.length}
                  </span>
                  <button type="button" onClick={() => go(1)} aria-label="Next" title="Next" className={arrow}>
                    <ChevronDown size={14} strokeWidth={STROKE} aria-hidden />
                  </button>
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
