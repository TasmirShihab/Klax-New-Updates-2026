import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronRight, Ellipsis, FolderOpenDot } from 'lucide-react'
import { BuddyFace } from '../buddy'
import { DoneMark } from './DoneMark'
import { ring } from './Menu'
import { byRecent, type ChatAgent, type Project, type Thread } from '../../lib/agentChat'

const STROKE = 1.6
/** How many projects the sidebar lists before the rest go behind More. */
const SHOWN = 3
/** The same as the agents' chat list and the top More menu. */
const GAP = 8
const EDGE = 12
const BESIDE = 560

const rowClass = 'flex h-[40px] w-full min-w-0 cursor-pointer items-center gap-[12px] rounded-[var(--radius-field)] px-[12px] text-left text-sm transition-colors'
const tone = (on: boolean) => (on ? 'bg-surface-selected font-medium text-grey-950' : 'text-grey-900 hover:bg-grey-50 hover:text-grey-950')

type Entry = { project: Project; threads: Thread[]; busy: boolean; ready: boolean }

function ProjectButton({ entry, current, wide = true, onOpen }: { entry: Entry; current: boolean; /** Lined up with the avatars in the sidebar. */ wide?: boolean; onOpen: () => void }) {
  return (
    <button type="button" onClick={onOpen} aria-current={current ? 'page' : undefined} title={entry.project.name} className={`${rowClass} ${tone(current)} ${ring}`}>
      <span className={`flex shrink-0 items-center justify-center text-grey-950 ${wide ? 'size-[34px]' : 'size-[20px]'}`}>
        <FolderOpenDot size={18} strokeWidth={STROKE} aria-hidden />
      </span>
      <span className={`min-w-0 flex-1 truncate ${entry.busy ? 'text-working' : ''}`}>{entry.project.name}</span>
      {entry.busy ? <span className="sr-only">, working</span> : entry.ready && <span className="sr-only">, done</span>}
      {entry.ready && !entry.busy && <DoneMark />}
    </button>
  )
}

/**
 * The sidebar's projects view: the workspace's projects, most recently used
 * first. Three are listed and the rest open beside the sidebar from More, level
 * with its row, the way an agent's chats do. A search lists every match.
 */
export function ProjectList({ projects, agents, working, done, currentId, needle, more, onMore, onOpen }: { projects: Project[]; agents: ChatAgent[]; working: string[]; done: string[]; currentId?: string; needle: string; /** More's row, while the rest are open beside it. */ more: HTMLElement | null; onMore: (row: HTMLElement | null) => void; onOpen: (projectId: string) => void }) {
  const row = useRef<HTMLButtonElement>(null)
  const all: Entry[] = projects
    .filter((p) => !needle || p.name.toLowerCase().includes(needle))
    .map((project) => {
      const threads = agents.flatMap((a) => a.threads.filter((t) => t.project === project.id))
      return { project, threads, busy: threads.some((t) => working.includes(t.id)), ready: threads.some((t) => done.includes(t.id)) }
    })
    .sort((a, b) => Math.min(...a.threads.map((t) => t.age ?? 0), Infinity) - Math.min(...b.threads.map((t) => t.age ?? 0), Infinity) || 0)
  const shown = needle ? all : all.slice(0, SHOWN)
  const rest = needle ? [] : all.slice(SHOWN)

  return (
    <ul className="mt-[4px] flex flex-col gap-[2px]">
      {shown.map((e) => (
        <li key={e.project.id}>
          <ProjectButton entry={e} current={e.project.id === currentId} onOpen={() => onOpen(e.project.id)} />
        </li>
      ))}
      {rest.length > 0 && (
        <li>
          <button
            ref={row}
            type="button"
            onClick={() => onMore(more ? null : row.current)}
            aria-haspopup="dialog"
            aria-expanded={!!more}
            title="More projects"
            className={`${rowClass} ${more ? 'bg-grey-100 text-grey-950' : 'text-grey-900 hover:bg-grey-50 hover:text-grey-950'} ${ring}`}
          >
            <span className="flex size-[34px] shrink-0 items-center justify-center text-grey-950">
              <Ellipsis size={18} strokeWidth={STROKE} aria-hidden />
            </span>
            <span className="min-w-0 flex-1 truncate">More</span>
            <ChevronRight size={14} strokeWidth={STROKE} aria-hidden className="shrink-0 text-grey-600" />
          </button>
          {more && (
            <MoreProjects
              anchor={more}
              onClose={() => onMore(null)}
              entries={rest}
              currentId={currentId}
              onOpen={(id) => {
                onMore(null)
                onOpen(id)
              }}
            />
          )}
        </li>
      )}
    </ul>
  )
}

/** The other projects, just outside the sidebar and tied to the More row. */
function MoreProjects({ anchor, entries, currentId, onOpen, onClose }: { anchor: HTMLElement; entries: Entry[]; currentId?: string; onOpen: (id: string) => void; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const [place, setPlace] = useState<{ top: number; left: number; arrow: number | null } | null>(null)

  useLayoutEffect(() => {
    const panel = ref.current
    if (!panel) return
    const r = anchor.getBoundingClientRect()
    const edge = anchor.closest('nav')!.getBoundingClientRect().right
    const beside = window.innerWidth >= BESIDE
    const top = Math.max(EDGE, Math.min(beside ? r.top - 7 : r.bottom + 4, window.innerHeight - panel.offsetHeight - EDGE))
    setPlace({ top, left: beside ? edge + GAP : r.left, arrow: beside ? r.top + r.height / 2 - top : null })
  }, [anchor, entries.length])

  useEffect(() => {
    ref.current?.querySelector('button')?.focus({ preventScroll: true })
  }, [])

  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node
      if (!ref.current?.contains(t) && !anchor.contains(t)) onClose()
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.preventDefault()
      e.stopPropagation()
      onClose()
      anchor.focus()
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey, true)
    window.addEventListener('resize', onClose)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey, true)
      window.removeEventListener('resize', onClose)
    }
  }, [anchor, onClose])

  return createPortal(
    <div
      ref={ref}
      role="dialog"
      aria-label="More projects"
      style={place ? { top: place.top, left: place.left } : { visibility: 'hidden', top: 0, left: 0 }}
      className="menu-pop fixed z-50 w-[220px] max-w-[calc(100vw-24px)] rounded-[var(--radius-card)] border border-solid border-rule bg-surface p-[6px] shadow-[var(--shadow-lifted)]"
    >
      {place && place.arrow !== null && <span aria-hidden style={{ top: place.arrow - 5 }} className="absolute left-[-6px] size-[10px] rotate-45 rounded-bl-[2px] border-b border-l border-solid border-rule bg-surface" />}
      <ul className="flex max-h-[min(400px,calc(100dvh-48px))] flex-col gap-[2px] overflow-y-auto [scrollbar-width:thin]">
        {entries.map((e) => (
          <li key={e.project.id}>
            <ProjectButton entry={e} wide={false} current={e.project.id === currentId} onOpen={() => onOpen(e.project.id)} />
          </li>
        ))}
      </ul>
    </div>,
    document.body,
  )
}

/** Every single chat, with Buddy and all the agents, most recent first. */
export function RecentChats({ agents, working, done, activeId, needle, onSelect }: { agents: ChatAgent[]; working: string[]; done: string[]; activeId: string; needle: string; onSelect: (thread: Thread, agent: ChatAgent) => void }) {
  const chats = agents
    .flatMap((agent) => agent.threads.map((thread) => ({ agent, thread })))
    .filter((c) => !needle || c.thread.title.toLowerCase().includes(needle))
    .sort((a, b) => byRecent(a.thread, b.thread))
  if (chats.length === 0) return null
  return (
    <section aria-labelledby="recent-chats">
      <h2 id="recent-chats" className="mt-[14px] px-[10px] py-[6px] text-sm text-grey-500">
        Recent chats
      </h2>
      <ul className="mt-[4px] flex flex-col gap-[2px]">
        {chats.map(({ agent, thread }) => {
          const busy = working.includes(thread.id)
          const ready = done.includes(thread.id)
          const active = thread.id === activeId
          const name = agent.name.split(' - ')[0]
          return (
            <li key={thread.id}>
              <button type="button" onClick={() => onSelect(thread, agent)} aria-current={active ? 'page' : undefined} title={`${thread.title} · ${name}`} className={`${rowClass} ${tone(active)} ${ring}`}>
                <span className="flex size-[34px] shrink-0 items-center justify-center">
                  {agent.avatar ? (
                    <img src={agent.avatar} alt="" width={24} height={24} className="size-[24px] rounded-[var(--radius-pill)] object-cover" />
                  ) : (
                    <span className="flex size-[24px] items-center justify-center">
                      <BuddyFace size="sm" />
                    </span>
                  )}
                </span>
                <span className={`min-w-0 flex-1 truncate ${busy ? 'text-working' : ''}`}>{thread.title}</span>
                <span className="sr-only">
                  , {name}
                  {busy ? ', working' : ready ? ', done' : ''}
                </span>
                {ready && !busy && <DoneMark />}
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
