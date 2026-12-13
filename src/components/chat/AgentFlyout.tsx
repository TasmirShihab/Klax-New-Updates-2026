import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronLeft, ChevronRight, Ellipsis, FolderOpenDot, Plus } from 'lucide-react'
import { ring } from './Menu'
import { BuddyFace } from '../buddy'
import { chatKind } from './ChatKind'
import { DoneMark } from './DoneMark'
import { DAYS } from './ChatHistory'
import { byRecent, type ChatAgent, type Project, type Thread } from '../../lib/agentChat'

const STROKE = 1.6
/** Gap between the sidebar and what opens beside it, as for More. */
const GAP = 8
const EDGE = 12
/** A chat with a project or routine under its name, and an individual one without. */
const ROW = 'h-[64px]'
const ROW_SINGLE = 'h-[44px]'
/** Below this there is no room beside the sidebar, so it opens over it. */
const BESIDE = 560

export type FlyoutProps = {
  agent: ChatAgent
  /** The row it belongs to: it opens level with it and points back at it. */
  anchor: HTMLElement
  projects: Project[]
  activeId: string
  working: string[]
  /** Chats finished since you last looked. */
  done: string[]
  onSelect: (thread: Thread) => void
  onNewChat: () => void
  onRename: (id: string, title: string) => void
  onDelete: (id: string) => void
  /** Files a chat under a project, or takes it out (undefined). */
  onMove: (id: string, projectId?: string) => void
  /** Makes a workspace project and returns its id. */
  onCreateProject: (name: string) => string
  onClose: () => void
}

/**
 * An agent's chats, just outside the sidebar and tied to its row like the More
 * menu. New chat is at the top right; each chat has its own options, where it
 * can be moved to a project. Buddy's is the same: the agents it made are there as
 * the chats they were made in.
 */
export function AgentFlyout({ agent, anchor, projects, activeId, working, done, onSelect, onNewChat, onRename, onDelete, onMove, onCreateProject, onClose }: FlyoutProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [place, setPlace] = useState<{ top: number; left: number; width: number; arrow: number | null } | null>(null)
  /** The chat whose options are open, and the button they hang from. */
  const [menu, setMenu] = useState<{ thread: Thread; button: HTMLElement } | null>(null)
  const [renaming, setRenaming] = useState<string | null>(null)
  const name = agent.name.split(' - ')[0]
  const threads = [...agent.threads].sort(byRecent)

  useLayoutEffect(() => {
    const panel = ref.current
    if (!panel) return
    const row = anchor.getBoundingClientRect()
    const edge = anchor.closest('nav')!.getBoundingClientRect().right
    const beside = window.innerWidth >= BESIDE
    const left = beside ? edge + GAP : EDGE
    const width = beside ? Math.min(320, window.innerWidth - left - EDGE) : window.innerWidth - EDGE * 2
    panel.style.width = `${width}px`
    const height = panel.offsetHeight
    const top = Math.max(EDGE, Math.min(beside ? row.top : row.bottom + 4, window.innerHeight - height - EDGE))
    setPlace({ top, left, width, arrow: beside ? row.top + row.height / 2 - top : null })
  }, [anchor, agent.id, threads.length])

  useEffect(() => {
    ref.current?.focus({ preventScroll: true })
  }, [agent.id])

  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      const t = e.target as HTMLElement
      /* Its own row toggles it; its chats' menus are drawn outside it. */
      if (!t.closest('[data-flyout]') && !anchor.contains(t)) onClose()
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.preventDefault()
      e.stopPropagation()
      if (menu) {
        menu.button.focus()
        return setMenu(null)
      }
      if (renaming) return setRenaming(null)
      onClose()
      anchor.querySelector<HTMLElement>('button[aria-haspopup]')?.focus()
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey, true)
    window.addEventListener('resize', onClose)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey, true)
      window.removeEventListener('resize', onClose)
    }
  }, [anchor, menu, renaming, onClose])

  const row = (t: Thread) => {
    const project = t.project && agent.projects?.includes(t.project) ? projects.find((p) => p.id === t.project) : undefined
    const active = t.id === activeId
    if (renaming === t.id)
      return (
        <li key={t.id} className={`flex items-center px-[4px] ${chatKind(t, project) ? ROW : ROW_SINGLE}`}>
          <input
            autoFocus
            defaultValue={t.title}
            aria-label="Chat name"
            onFocus={(e) => e.currentTarget.select()}
            onBlur={(e) => {
              const next = e.currentTarget.value.trim()
              if (next && next !== t.title) onRename(t.id, next)
              setRenaming(null)
            }}
            onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
            className="h-[36px] w-full rounded-[var(--radius-xs)] border border-solid border-grey-400 bg-surface px-[10px] text-sm text-grey-950 outline-none"
          />
        </li>
      )
    const open = menu?.thread.id === t.id
    const kind = chatKind(t, project)
    const height = kind ? ROW : ROW_SINGLE
    return (
      <li key={t.id} className={`group/chat relative rounded-[var(--radius-control)] transition-colors ${active || open ? 'bg-surface-selected' : 'focus-within:bg-grey-50 hover:bg-grey-50'}`}>
        <button
          type="button"
          onClick={() => onSelect(t)}
          aria-current={active ? 'page' : undefined}
          title={t.title}
          className={`flex w-full min-w-0 cursor-pointer flex-col justify-center gap-[6px] rounded-[var(--radius-control)] px-[12px] text-left ${height} ${ring}`}
        >
          <span className="flex w-full items-center gap-[10px]">
            <span className={`min-w-0 flex-1 truncate text-sm/[var(--leading-snug)] font-medium ${working.includes(t.id) ? 'text-working' : 'text-grey-950'}`}>
              {t.title}
              {working.includes(t.id) ? <span className="sr-only">, working</span> : done.includes(t.id) && <span className="sr-only">, done</span>}
            </span>
            {done.includes(t.id) && <DoneMark className="group-focus-within/chat:invisible group-hover/chat:invisible" />}
            {/* The time makes way for the options. */}
            <span className={`figures shrink-0 text-xs text-grey-600 group-focus-within/chat:invisible group-hover/chat:invisible [@media(hover:none)]:invisible ${open ? 'invisible' : ''}`}>{t.at}</span>
          </span>
          {kind && (
            <span className="flex min-w-0 items-center gap-[6px] text-xs/[var(--leading-snug)] text-grey-600">
              <kind.Icon size={13} strokeWidth={STROKE} aria-hidden className="shrink-0" />
              <span className="truncate">{kind.label}</span>
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={(e) => setMenu(open ? null : { thread: t, button: e.currentTarget })}
          aria-label={`Options for ${t.title}`}
          aria-haspopup="menu"
          aria-expanded={open}
          title="Options"
          className={`absolute ${kind ? 'top-[7px]' : 'top-[8px]'} right-[6px] flex size-[28px] cursor-pointer items-center justify-center rounded-[var(--radius-xs)] text-grey-600 hover:bg-grey-200/60 hover:text-grey-950 group-focus-within/chat:opacity-100 group-hover/chat:opacity-100 [@media(hover:none)]:opacity-100 ${open ? 'opacity-100' : 'opacity-0'} ${ring}`}
        >
          <Ellipsis size={16} strokeWidth={STROKE} aria-hidden />
        </button>
      </li>
    )
  }

  return createPortal(
    <>
      <div
        ref={ref}
        data-flyout
        tabIndex={-1}
        role="dialog"
        aria-label={`Chats with ${name}`}
        style={place ? { top: place.top, left: place.left, width: place.width } : { visibility: 'hidden', top: 0, left: 0 }}
        className="menu-pop fixed z-50 flex max-h-[min(600px,calc(100dvh-24px))] flex-col rounded-[var(--radius-card)] border border-solid border-rule bg-surface shadow-[var(--shadow-lifted)] outline-none"
      >
        {place && place.arrow !== null && <span aria-hidden style={{ top: place.arrow - 5 }} className="absolute left-[-6px] size-[10px] rotate-45 rounded-bl-[2px] border-b border-l border-solid border-rule bg-surface" />}

        <div className="flex shrink-0 items-center gap-[10px] px-[14px] pt-[12px] pb-[10px]">
          {agent.avatar ? <img src={agent.avatar} alt="" width={28} height={28} className="size-[28px] shrink-0 rounded-[var(--radius-pill)] object-cover" /> : <BuddyFace size="sm" className="shrink-0" />}
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-sm/[var(--leading-snug)] font-medium text-grey-950">{name}</h2>
            <p className="truncate text-xs/[var(--leading-snug)] text-grey-500">
              {agent.id === 'buddy' && 'Super agent · '}
              <span className="figures">{threads.length}</span> {threads.length === 1 ? 'chat' : 'chats'}
            </p>
          </div>
          <button type="button" onClick={onNewChat} className={`flex h-[32px] shrink-0 cursor-pointer items-center gap-[6px] rounded-[var(--radius-control)] border border-solid border-rule bg-surface px-[10px] text-sm font-medium text-grey-950 transition-colors hover:bg-grey-50 ${ring}`}>
            <Plus size={16} strokeWidth={STROKE} aria-hidden />
            New chat
          </button>
        </div>

        <div onScroll={() => setMenu(null)} className="min-h-0 flex-1 overflow-y-auto border-t border-solid border-rule px-[8px] pb-[10px] [scrollbar-width:thin]">
          {DAYS.map((d) => {
            const items = threads.filter((t) => d.test(t.age ?? 0))
            return (
              items.length > 0 && (
                <section key={d.label} aria-label={d.label}>
                  <h3 className="px-[12px] pt-[14px] pb-[6px] text-xs font-medium text-grey-600">{d.label}</h3>
                  <ul className="flex flex-col gap-[4px]">{items.map(row)}</ul>
                </section>
              )
            )
          })}
          {threads.length === 0 && <p className="px-[10px] py-[20px] text-center text-sm text-grey-500">No chats with {name} yet.</p>}
        </div>
      </div>

      {menu && (
        <ChatMenu
          key={menu.thread.id}
          button={menu.button}
          thread={agent.threads.find((t) => t.id === menu.thread.id) ?? menu.thread}
          current={menu.thread.project && agent.projects?.includes(menu.thread.project) ? menu.thread.project : undefined}
          projects={projects}
          onMove={(p) => {
            onMove(menu.thread.id, p)
            setMenu(null)
          }}
          onCreateProject={(n) => {
            onMove(menu.thread.id, onCreateProject(n))
            setMenu(null)
          }}
          onRename={() => {
            setRenaming(menu.thread.id)
            setMenu(null)
          }}
          onDelete={() => {
            onDelete(menu.thread.id)
            setMenu(null)
          }}
        />
      )}
    </>,
    document.body,
  )
}

const item = `flex h-[36px] w-full cursor-pointer items-center gap-[10px] rounded-[var(--radius-xs)] px-[10px] text-left text-sm whitespace-nowrap transition-colors ${ring}`

/** One chat's options. "Move to project" turns the menu into the list of projects. */
function ChatMenu({ button, thread, current, projects, onMove, onCreateProject, onRename, onDelete }: { button: HTMLElement; thread: Thread; current?: string; projects: Project[]; onMove: (projectId?: string) => void; onCreateProject: (name: string) => void; onRename: () => void; onDelete: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const [moving, setMoving] = useState(false)
  const [adding, setAdding] = useState(false)
  useFloat(ref, button, `${moving}`)

  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('button')?.focus({ preventScroll: true })
  }, [moving])

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    e.preventDefault()
    const all = [...(ref.current?.querySelectorAll<HTMLButtonElement>('button') ?? [])]
    const at = all.indexOf(document.activeElement as HTMLButtonElement)
    all[(at + (e.key === 'ArrowDown' ? 1 : all.length - 1)) % all.length]?.focus()
  }

  const plain = (icon: ReactNode, label: string, onClick: () => void, end?: ReactNode) => (
    <button type="button" role="menuitem" onClick={onClick} className={`${item} text-grey-900 hover:bg-grey-50`}>
      {icon}
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {end}
    </button>
  )

  return (
    <div ref={ref} data-flyout role="menu" aria-label={`Options for ${thread.title}`} onKeyDown={onKeyDown} className="menu-pop fixed z-[60] flex max-h-[min(340px,calc(100dvh-24px))] w-[220px] flex-col gap-[2px] overflow-y-auto rounded-[var(--radius-card)] border border-solid border-rule bg-surface p-[6px] shadow-[var(--shadow-lifted)] [scrollbar-width:thin]">
      {moving ? (
        <>
          <button type="button" onClick={() => setMoving(false)} className={`${item} gap-[6px] text-xs! text-grey-500 hover:bg-grey-50`}>
            <ChevronLeft size={14} strokeWidth={STROKE} aria-hidden />
            Move to project
          </button>
          {projects.map((p) => (
            <button key={p.id} type="button" role="menuitemradio" aria-checked={p.id === current} onClick={() => onMove(p.id)} className={`${item} text-grey-900 hover:bg-grey-50`}>
              <FolderOpenDot size={16} strokeWidth={STROKE} aria-hidden className="shrink-0 text-grey-600" />
              <span className="min-w-0 flex-1 truncate">{p.name}</span>
              {p.id === current && <Check size={16} strokeWidth={1.75} aria-hidden className="shrink-0" />}
            </button>
          ))}
          {adding ? (
            <input
              autoFocus
              placeholder="Project name"
              aria-label="New project name"
              onKeyDown={(e) => {
                const name = e.currentTarget.value.trim()
                if (e.key === 'Enter' && name) onCreateProject(name)
              }}
              className="h-[36px] w-full shrink-0 rounded-[var(--radius-xs)] border border-solid border-grey-400 bg-surface px-[10px] text-sm text-grey-950 outline-none placeholder:text-grey-500"
            />
          ) : (
            plain(<Plus size={16} strokeWidth={STROKE} aria-hidden className="shrink-0 text-grey-600" />, 'New project', () => setAdding(true))
          )}
        </>
      ) : (
        <>
          {plain(null, 'Move to project', () => setMoving(true), <ChevronRight size={14} strokeWidth={STROKE} aria-hidden className="shrink-0 text-grey-500" />)}
          {current && plain(null, 'Remove from project', () => onMove(undefined))}
          {plain(null, 'Rename', onRename)}
          <button type="button" role="menuitem" onClick={onDelete} className={`${item} text-alert hover:bg-alert-tint`}>
            Delete chat
          </button>
        </>
      )}
    </div>
  )
}

/** Places a menu under a button, right edges level, and keeps it on screen. */
function useFloat(ref: RefObject<HTMLDivElement | null>, button: HTMLElement, key: string) {
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const b = button.getBoundingClientRect()
    const below = b.bottom + 4 + el.offsetHeight <= window.innerHeight - EDGE
    el.style.top = `${Math.max(EDGE, below ? b.bottom + 4 : Math.max(EDGE, Math.min(b.top, window.innerHeight - EDGE - el.offsetHeight)))}px`
    /* To the right of the list when there is room, so the chat stays in view. */
    const right = b.right + 10
    el.style.left = `${right + el.offsetWidth <= window.innerWidth - EDGE && !below ? right : Math.max(EDGE, Math.min(b.right - el.offsetWidth, window.innerWidth - EDGE - el.offsetWidth))}px`
  }, [ref, button, key])
}
