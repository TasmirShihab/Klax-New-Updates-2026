import { useState } from 'react'
import { Check, ChevronDown, CircleDashed, Ellipsis, FileText, Folder, RefreshCw, ShieldCheck, X } from 'lucide-react'
import { MenuButton, ring } from './Menu'
import { BuddyFace } from '../buddy'
import { DoneMark } from './DoneMark'
import { FileIcon } from './ChatMessage'
import { DAYS } from './ChatHistory'
import { TaskMenu } from './TaskMenu'
import { PillTabs } from '../ui/PillTabs'
import type { ChatAgent, Project, Thread } from '../../lib/agentChat'
import type { Entry } from '../../lib/timeline'
import { indexOf, type IndexItem } from '../../lib/conversationIndex'
import { KIND_LABEL, fileKind, previewOf, type FileKind } from '../../lib/files'
import type { Decision } from './ConnectionCard'

const STROKE = 1.6
/** The Library's "Shared by" filter is built but hidden for now. */
const SHOW_SHARED_BY = false

type View = 'activities' | 'routines' | 'library'
type Group = { key: string; label: string; items: IndexItem[] }

/**
 * What is in one agent's conversation (the history button in the header), in
 * three views. Each lists points in the one conversation, and choosing one
 * scrolls there.
 *   Activities  the threads you worked on with the agent, by day; a thread
 *               filed in a project names it, and the name opens the project page
 *   Routines  what the agent ran on its own
 *   Library   every image, PDF and file shared, by you or by the agent
 * Each task has its own options: move it to a project or out of one, rename
 * it, or delete it.
 */
export function ThreadIndex({ agent, entries, projects, working, done, decisions, onJump, onOpenProject, onRename, onMove, onCreateProject, onDelete, onClose }: {
  agent: ChatAgent
  entries: Entry[]
  projects: Project[]
  working: string[]
  done: string[]
  decisions: Record<string, Decision>
  onJump: (target: string) => void
  onOpenProject: (projectId: string) => void
  onRename: (id: string, title: string) => void
  /** Files a task under a project, or takes it out (undefined). */
  onMove: (id: string, projectId?: string) => void
  /** Makes a workspace project and returns its id. */
  onCreateProject: (name: string) => string
  onDelete: (id: string) => void
  onClose: () => void
}) {
  const [view, setView] = useState<View>('activities')
  /** The task whose options are open, and the button they hang from. */
  const [menu, setMenu] = useState<{ thread: Thread; button: HTMLElement } | null>(null)
  const [renaming, setRenaming] = useState<string | null>(null)
  const [from, setFrom] = useState<'all' | 'you' | 'agent'>('all')
  const [kind, setKind] = useState<FileKind | 'all'>('all')
  const name = agent.name.split(' - ')[0]
  const project = (id?: string) => (id ? projects.find((p) => p.id === id) : undefined)
  const commitName = (t: Thread, value: string) => {
    const next = value.trim()
    if (next && next !== t.title) onRename(t.id, next)
    setRenaming(null)
  }

  /* Newest first. */
  const everything = indexOf(agent, entries, decisions, working, done).reverse()
  const tasks = everything.filter((i) => i.kind === 'tasks')
  const activities = tasks.filter((i) => !i.routine)
  const routines = tasks.filter((i) => i.routine)
  const files = everything.filter((i) => i.kind === 'files')
  const shownFiles = files.filter((f) => (from === 'all' || f.from === from) && (kind === 'all' || fileKind(f.title) === kind))

  const byDay: Group[] = DAYS.map((d) => ({ key: d.label, label: d.label, items: activities.filter((i) => d.test(i.thread.age ?? 0)) }))

  const empty: Record<View, string> = {
    activities: `No threads with ${name} yet.`,
    routines: `${name} hasn’t run a routine yet.`,
    library: files.length ? 'No files match.' : `No files with ${name} yet.`,
  }

  /** One task or approval. Tasks carry their options. */
  const row = (item: IndexItem) => (
    <li key={item.key} className="group/item relative">
      {item.kind === 'tasks' && renaming === item.thread.id ? (
        <div className="flex items-center px-[6px] py-[6px]">
          <input
            autoFocus
            defaultValue={item.thread.title}
            aria-label="Task name"
            onFocus={(e) => e.currentTarget.select()}
            onBlur={(e) => commitName(item.thread, e.currentTarget.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commitName(item.thread, e.currentTarget.value)
              if (e.key === 'Escape') {
                e.preventDefault()
                setRenaming(null)
              }
            }}
            className="h-[36px] w-full min-w-0 rounded-[var(--radius-xs)] border border-solid border-grey-400 bg-surface px-[8px] text-sm text-grey-950 outline-none"
          />
        </div>
      ) : (
        /* The whole row goes to the point in the conversation; the project's
           name, sitting above that, opens the project instead. */
        <div className={`flex w-full items-start gap-[10px] rounded-[var(--radius-control)] px-[10px] py-[9px] transition-colors group-hover/item:bg-grey-50 ${item.kind === 'tasks' ? 'pr-[40px]' : ''}`}>
          <span className="mt-[1px] flex size-[28px] shrink-0 items-center justify-center rounded-[var(--radius-xs)] bg-surface-sunk text-grey-600">
            <ItemIcon item={item} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-[6px]">
              <button
                type="button"
                onClick={() => onJump(item.target)}
                className="min-w-0 cursor-pointer truncate text-left text-sm/[var(--leading-snug)] text-grey-950 outline-none after:absolute after:inset-0 after:rounded-[var(--radius-control)] focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-grey-900"
              >
                {item.title}
              </button>
              {item.status === 'done' && <DoneMark />}
            </span>
            <span className="mt-[2px] flex min-w-0 items-center gap-[6px] text-xs/[var(--leading-snug)] text-grey-500">
              {item.kind === 'tasks' && project(item.thread.project) && (
                <span className="flex shrink-0 items-center gap-[6px]">
                  <button
                    type="button"
                    onClick={() => onOpenProject(item.thread.project!)}
                    title={`Open ${project(item.thread.project)!.name}`}
                    className={`relative z-[1] -mx-[3px] flex cursor-pointer items-center gap-[4px] rounded-[var(--radius-xs)] px-[3px] text-grey-600 underline-offset-2 transition-colors hover:text-grey-950 hover:underline ${ring}`}
                  >
                    <Folder size={11} strokeWidth={STROKE} aria-hidden />
                    {project(item.thread.project)!.name}
                  </button>
                  <span aria-hidden>·</span>
                </span>
              )}
              <span className="truncate">{item.status === 'working' ? 'Working on it' : item.kind === 'approvals' ? item.meta : item.when}</span>
            </span>
          </span>
          {item.kind === 'approvals' && <Status status={item.status} />}
        </div>
      )}
      {item.kind === 'tasks' && renaming !== item.thread.id && (
        <button
          type="button"
          onClick={(e) => setMenu(menu?.thread.id === item.thread.id ? null : { thread: item.thread, button: e.currentTarget })}
          aria-label={`Options for ${item.title}`}
          aria-haspopup="menu"
          aria-expanded={menu?.thread.id === item.thread.id}
          title="Options"
          className={`absolute top-[8px] right-[6px] flex size-[28px] cursor-pointer items-center justify-center rounded-[var(--radius-xs)] text-grey-600 transition-opacity hover:bg-grey-200/60 hover:text-grey-950 group-focus-within/item:opacity-100 group-hover/item:opacity-100 [@media(hover:none)]:opacity-100 ${menu?.thread.id === item.thread.id ? 'bg-grey-200/60 opacity-100' : 'opacity-0'} ${ring}`}
        >
          <Ellipsis size={16} strokeWidth={STROKE} aria-hidden />
        </button>
      )}
    </li>
  )

  const groups = (list: Group[]) => (
    <div className="flex flex-col gap-[12px]">
      {list
        .filter((g) => g.items.length)
        .map((g) => (
          <section key={g.key} aria-label={g.label}>
            <h3 className="flex px-[10px] pb-[4px] text-xs font-medium text-grey-600">{g.label}</h3>
            <ul className="flex flex-col gap-[2px]">{g.items.map((i) => row(i))}</ul>
          </section>
        ))}
    </div>
  )

  const count = { activities: activities.length, routines: routines.length, library: files.length }
  const isEmpty = { activities: !activities.length, routines: !routines.length, library: !shownFiles.length }[view]
  const filterButton = 'flex h-[30px] min-w-0 cursor-pointer items-center gap-[4px] rounded-[var(--radius-xs)] px-[8px] text-xs text-grey-600 transition-colors hover:bg-grey-50 hover:text-grey-950 aria-expanded:bg-grey-100 aria-expanded:text-grey-950'

  return (
    <aside
      aria-label={`Threads with ${name}`}
      onKeyDown={(e) => {
        if (e.key !== 'Escape' || e.defaultPrevented) return
        e.preventDefault()
        onClose()
      }}
      className="flex h-full w-full flex-col border-l border-solid border-rule bg-canvas"
    >
      <div className="flex h-[60px] shrink-0 items-center gap-[10px] px-[16px] sm:h-[72px]">
        {agent.avatar ? <img src={agent.avatar} alt="" width={28} height={28} className="size-[28px] shrink-0 rounded-[var(--radius-pill)] border border-solid border-grey-50" /> : <BuddyFace size="sm" />}
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-base/[var(--leading-snug)] font-medium text-grey-950">Threads with {name}</h2>
          <p className="truncate text-xs text-grey-500">Choose one to go back to it</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close" title="Close" className={`flex size-[34px] shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-card)] border-[0.25px] border-solid border-grey-200 bg-surface text-grey-950 transition-colors hover:bg-grey-50 hover:text-grey-950 ${ring}`}>
          <X size={18} strokeWidth={STROKE} aria-hidden />
        </button>
      </div>

      <div className="shrink-0 px-[12px] pt-[4px]">
        <PillTabs
          label="Show"
          idPrefix="index"
          panelId="index-list"
          fill
          value={view}
          onChange={setView}
          tabs={[
            { id: 'activities', label: 'Activities', count: count.activities },
            { id: 'routines', label: 'Routines', count: count.routines },
            { id: 'library', label: 'Library', count: count.library },
          ]}
        />
        {view === 'library' && files.length > 0 && (
          <div className="mt-[8px] flex items-center gap-[4px]">
            {SHOW_SHARED_BY && <MenuButton
              label="Shared by"
              title="Filter by who shared it"
              buttonClass={`${filterButton} ${from !== 'all' ? 'bg-grey-50 text-grey-950' : ''}`}
              menuClass="top-[calc(100%+4px)] left-0"
              items={[
                { label: 'From everyone', selected: from === 'all', onSelect: () => setFrom('all') },
                { label: 'From you', selected: from === 'you', onSelect: () => setFrom('you') },
                { label: `From ${name}`, selected: from === 'agent', onSelect: () => setFrom('agent') },
              ]}
            >
              <span className="truncate">{from === 'all' ? 'From everyone' : from === 'you' ? 'From you' : `From ${name}`}</span>
              <ChevronDown size={13} strokeWidth={STROKE} aria-hidden className="shrink-0" />
            </MenuButton>}
            <MenuButton
              label="File type"
              title="Filter by type"
              buttonClass={`${filterButton} bg-grey-50 text-grey-950`}
              menuClass="top-[calc(100%+4px)] left-0"
              items={[
                { label: 'All types', selected: kind === 'all', onSelect: () => setKind('all') },
                ...(Object.keys(KIND_LABEL) as FileKind[]).map((k) => ({ label: KIND_LABEL[k], selected: kind === k, onSelect: () => setKind(k) })),
              ]}
            >
              <span className="truncate">{kind === 'all' ? 'All types' : KIND_LABEL[kind]}</span>
              <ChevronDown size={13} strokeWidth={STROKE} aria-hidden className="shrink-0" />
            </MenuButton>
          </div>
        )}
      </div>

      <div id="index-list" role="tabpanel" aria-labelledby={`index-${view}`} className="min-h-0 flex-1 overflow-y-auto px-[8px] pt-[12px] pb-[16px] [scrollbar-width:thin]">
        {isEmpty ? (
          <p className="px-[12px] pt-[8px] text-sm text-grey-500">{empty[view]}</p>
        ) : view === 'activities' ? (
          groups(byDay)
        ) : view === 'routines' ? (
          <ul className="flex flex-col gap-[2px]">{routines.map((i) => row(i))}</ul>
        ) : (
          <ul className="grid grid-cols-2 gap-[8px] px-[4px]">
            {shownFiles.map((f) => {
              const preview = previewOf(f.title)
              return (
                <li key={f.key} className="min-w-0">
                  <button type="button" onClick={() => onJump(f.target)} title={`${f.title} · ${f.thread.title}`} className={`flex w-full cursor-pointer flex-col overflow-hidden rounded-[var(--radius-control)] border border-solid border-rule bg-surface text-left transition-colors hover:border-rule-strong ${ring}`}>
                    <span className="flex aspect-[3/2] w-full items-center justify-center bg-surface-sunk">
                      {preview ? <img src={preview} alt="" width={240} height={160} className="size-full object-cover" /> : <FileIcon name={f.title} size={28} />}
                    </span>
                    <span className="block w-full min-w-0 px-[10px] py-[8px]">
                      <span className="block truncate text-xs/[var(--leading-snug)] font-medium text-grey-950">{f.title}</span>
                      <span className="mt-[2px] block truncate text-xs/[var(--leading-snug)] text-grey-500">
                        {f.from === 'you' ? 'You' : name} · {f.when}
                      </span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      {menu && (
        <TaskMenu
          key={menu.thread.id}
          button={menu.button}
          thread={agent.threads.find((t) => t.id === menu.thread.id) ?? menu.thread}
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
          onClose={() => setMenu(null)}
        />
      )}
    </aside>
  )
}

/** A task, a file or an approval, by its icon. */
export function ItemIcon({ item, size = 15 }: { item: IndexItem; size?: number }) {
  if (item.kind === 'files') return item.title ? <FileIcon name={item.title} size={size} /> : <FileText size={size} strokeWidth={STROKE} aria-hidden />
  if (item.kind === 'approvals') return <ShieldCheck size={size} strokeWidth={STROKE} aria-hidden />
  return item.routine ? <RefreshCw size={size - 1} strokeWidth={STROKE} aria-hidden /> : <CircleDashed size={size} strokeWidth={STROKE} aria-hidden />
}

/** Where an approval stands. */
export function Status({ status }: { status?: IndexItem['status'] }) {
  if (status === 'approved')
    return (
      <span className="mt-[4px] flex shrink-0 items-center gap-[4px] text-xs text-success">
        <Check size={12} strokeWidth={2} aria-hidden />
        Approved
      </span>
    )
  return <span className={`mt-[4px] shrink-0 text-xs ${status === 'declined' ? 'text-grey-500' : 'font-medium text-grey-950'}`}>{status === 'declined' ? 'Declined' : 'Waiting'}</span>
}
