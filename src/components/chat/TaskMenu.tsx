import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronLeft, ChevronRight, FolderOpenDot, Plus } from 'lucide-react'
import { ring } from './Menu'
import type { Project, Thread } from '../../lib/agentChat'

const STROKE = 1.6
const EDGE = 12

const item = `flex h-[36px] w-full cursor-pointer items-center gap-[10px] rounded-[var(--radius-xs)] px-[10px] text-left text-sm whitespace-nowrap transition-colors ${ring}`

/**
 * One task's options, hung from its ⋯ button. "Move to project" turns the menu
 * into the list of projects; a task is in one project at most. Clicking
 * outside or Escape closes it.
 */
export function TaskMenu({ button, thread, projects, onMove, onCreateProject, onRename, onDelete, onClose }: { button: HTMLElement; thread: Thread; projects: Project[]; onMove: (projectId?: string) => void; onCreateProject: (name: string) => void; onRename: () => void; onDelete: () => void; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const [moving, setMoving] = useState(false)
  const [adding, setAdding] = useState(false)
  const current = thread.project

  /* Under the button, right edges level, and kept on screen. */
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const b = button.getBoundingClientRect()
    const below = b.bottom + 4 + el.offsetHeight <= window.innerHeight - EDGE
    el.style.top = `${below ? b.bottom + 4 : Math.max(EDGE, b.top - 4 - el.offsetHeight)}px`
    el.style.left = `${Math.max(EDGE, Math.min(b.right - el.offsetWidth, window.innerWidth - EDGE - el.offsetWidth))}px`
  }, [button, moving, adding])

  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('button')?.focus({ preventScroll: true })
  }, [moving])

  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node
      if (!ref.current?.contains(t) && !button.contains(t)) onClose()
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.preventDefault()
      e.stopPropagation()
      onClose()
      button.focus()
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey, true)
    window.addEventListener('resize', onClose)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey, true)
      window.removeEventListener('resize', onClose)
    }
  }, [button, onClose])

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

  return createPortal(
    <div ref={ref} role="menu" aria-label={`Options for ${thread.title}`} onKeyDown={onKeyDown} className="menu-pop fixed z-[60] flex max-h-[min(340px,calc(100dvh-24px))] w-[220px] flex-col gap-[2px] overflow-y-auto rounded-[var(--radius-card)] border border-solid border-rule bg-surface p-[6px] shadow-[var(--shadow-lifted)] [scrollbar-width:thin]">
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
            Delete task
          </button>
        </>
      )}
    </div>,
    document.body,
  )
}
