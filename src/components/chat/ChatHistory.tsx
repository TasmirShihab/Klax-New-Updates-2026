import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Folder, Repeat, Search, X } from 'lucide-react'
import { ring } from './Menu'
import { PillTabs } from '../ui/PillTabs'
import { BuddyFace } from '../buddy'
import { chatKind } from './ChatKind'
import { DoneMark } from './DoneMark'
import { byRecent, type ChatAgent, type Project, type Thread } from '../../lib/agentChat'

const STROKE = 1.6

/** How the history is laid out when nobody is searching. */
type View = 'recent' | 'projects' | 'routines'

/** Which part of the agent's history to show: one project, chats in no project ('none'), or everything. */
export type HistoryFilter = string | undefined

export const DAYS: { label: string; test: (age: number) => boolean }[] = [
  { label: 'Today', test: (a) => a === 0 },
  { label: 'Yesterday', test: (a) => a === 1 },
  { label: 'Previous 7 days', test: (a) => a >= 2 && a <= 7 },
  { label: 'Earlier', test: (a) => a > 7 },
]

type Hit = { thread: Thread; agent: ChatAgent }

/**
 * An agent's chat history, in the column on the right. It is laid out beside
 * the chat, not over it, and stays while you move between chats, always showing
 * the agent you are with. Three views answer the three ways people look back:
 *   Recent    "what was I doing?"            by day, newest first
 *   Projects  "where is the work for X?"     by project, then no project
 *   Routines  "what did it do on its own?"   runs a routine started
 * Search cuts across all three: chat names, project names and words inside
 * the chats, highlighted where they match. It can widen to every agent.
 */
export function ChatHistoryPanel({
  agent,
  agents,
  projects,
  activeId,
  working,
  done,
  filter: initialFilter,
  query: initialQuery = '',
  everyone: initialEveryone = false,
  onSelect,
  onClose,
}: {
  agent: ChatAgent
  /** Every agent (Buddy included), for searching all of them. */
  agents: ChatAgent[]
  projects: Project[]
  activeId: string
  working: string[]
  /** Chats finished since you last looked. */
  done: string[]
  filter?: HistoryFilter
  /** Opens already searching, e.g. from the sidebar's search. */
  query?: string
  everyone?: boolean
  onSelect: (thread: Thread, agent: ChatAgent) => void
  onClose: () => void
}) {
  const [query, setQuery] = useState(initialQuery)
  const [view, setView] = useState<View>(initialFilter && initialFilter !== 'none' ? 'projects' : 'recent')
  const [filter, setFilter] = useState<HistoryFilter>(initialFilter)
  const [everyone, setEveryone] = useState(initialEveryone)
  const field = useRef<HTMLInputElement>(null)
  const name = agent.name.split(' - ')[0]
  const needle = query.trim().toLowerCase()
  const projectOf = useMemo(() => Object.fromEntries(projects.map((p) => [p.id, p])), [projects])

  useEffect(() => field.current?.focus({ preventScroll: true }), [])

  /* Moving to an agent that doesn't work in the filtered project shows everything again. */
  if (filter && filter !== 'none' && !agent.projects?.includes(filter)) setFilter(undefined)

  /** A chat's project, but only while its agent still works in that project. */
  const projectFor = (t: Thread, a: ChatAgent) => (t.project && a.projects?.includes(t.project) ? projectOf[t.project] : undefined)
  const inFilter = (t: Thread, a: ChatAgent) => !filter || (filter === 'none' ? !projectFor(t, a) : projectFor(t, a)?.id === filter)

  const mine: Hit[] = agent.threads.filter((t) => inFilter(t, agent)).sort(byRecent).map((thread) => ({ thread, agent }))

  const hits: Hit[] = useMemo(() => {
    if (!needle) return []
    const pool = everyone ? agents : [agent]
    return pool
      .flatMap((a) => a.threads.filter((t) => everyone || inFilter(t, a)).map((thread) => ({ thread, agent: a })))
      .filter(({ thread: t, agent: a }) => [t.title, t.preview ?? '', projectFor(t, a)?.name ?? '', everyone ? a.name : ''].some((s) => s.toLowerCase().includes(needle)))
      .sort((x, y) => byRecent(x.thread, y.thread))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needle, everyone, agents, agent, filter, projectOf])

  const routines = mine.filter((h) => h.thread.routine)
  const counts: Record<View, number> = { recent: mine.length, projects: mine.filter((h) => projectFor(h.thread, agent)).length, routines: routines.length }

  const row = (h: Hit) => (
    <HistoryRow
      key={h.thread.id}
      hit={h}
      project={projectFor(h.thread, h.agent)}
      showKind={!!needle || view !== 'projects'}
      showAgent={everyone && !!needle}
      active={h.thread.id === activeId}
      working={working.includes(h.thread.id)}
      done={done.includes(h.thread.id)}
      needle={needle}
      onSelect={() => onSelect(h.thread, h.agent)}
      onProject={(id) => {
        setFilter(id)
        setQuery('')
        setView('projects')
      }}
    />
  )
  const section = (label: ReactNode, items: Hit[], key: string) =>
    items.length > 0 && (
      <section key={key} className="mt-[8px] first:mt-0">
        <h3 className="flex items-center gap-[6px] px-[12px] pt-[10px] pb-[4px] text-xs font-medium text-grey-600">{label}</h3>
        <ul className="flex flex-col gap-[4px]">{items.map(row)}</ul>
      </section>
    )

  /* The Projects view: each of the agent's projects, newest first, then the chats in none. */
  const projectSections = () => {
    const ids = (agent.projects ?? []).filter((id) => projectOf[id] && (!filter || filter === id))
    const groups = ids
      .map((id) => ({ project: projectOf[id], items: mine.filter((h) => h.thread.project === id) }))
      .sort((a, b) => (a.items[0]?.thread.age ?? 99) - (b.items[0]?.thread.age ?? 99))
    const none = mine.filter((h) => !projectFor(h.thread, agent))
    return (
      <>
        {groups.map(({ project: p, items }) => (
          <section key={p.id} className="mt-[8px] first:mt-0">
            <div className="px-[12px] pt-[10px] pb-[4px]">
              <h3 className="flex items-center gap-[6px] text-xs font-medium text-grey-600">
                <Folder size={12} strokeWidth={STROKE} aria-hidden />
                {p.name}
                <span className="figures font-normal">· {items.length}</span>
              </h3>
              <ProjectContext project={p} agents={agents.filter((a) => a.id !== agent.id && a.projects?.includes(p.id))} />
            </div>
            {items.length ? <ul className="flex flex-col gap-[4px]">{items.map(row)}</ul> : <p className="px-[12px] pb-[6px] text-sm text-grey-500">No chats with {name} in this project yet.</p>}
          </section>
        ))}
        {(!filter || filter === 'none') && section('No project', none, 'none')}
      </>
    )
  }

  const filterLabel = filter === 'none' ? 'No project' : filter ? projectOf[filter]?.name : undefined

  return (
    <aside
      aria-label={`Chat history with ${name}`}
      onKeyDown={(e) => {
        /* Escape clears a search first, then closes. */
        if (e.key !== 'Escape') return
        e.preventDefault()
        if (query) setQuery('')
        else onClose()
      }}
      className="flex h-full w-full flex-col border-l border-solid border-rule bg-canvas"
    >
        <div className="flex h-[60px] shrink-0 items-center gap-[10px] px-[16px] sm:h-[72px]">
          {agent.avatar ? <img src={agent.avatar} alt="" width={28} height={28} className="size-[28px] shrink-0 rounded-[var(--radius-pill)] border border-solid border-grey-50" /> : <BuddyFace size="sm" />}
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-base/[var(--leading-snug)] font-medium text-grey-950">Chat history</h2>
            <p className="truncate text-xs text-grey-500">
              {name} · <span className="figures">{agent.threads.length}</span> {agent.threads.length === 1 ? 'chat' : 'chats'}
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close chat history" title="Close" className={`flex size-[34px] shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-card)] border-[0.25px] border-solid border-grey-200 bg-surface text-grey-950 transition-colors hover:bg-grey-50 hover:text-grey-950 ${ring}`}>
            <X size={18} strokeWidth={STROKE} aria-hidden />
          </button>
        </div>

        <div className="flex shrink-0 flex-col gap-[10px] px-[16px] pt-[4px]">
          <label className="flex h-[40px] items-center gap-[10px] rounded-[var(--radius-xs)] border border-solid border-rule bg-surface px-[12px] text-grey-500 transition-colors focus-within:border-grey-400">
            <Search size={16} strokeWidth={STROKE} aria-hidden className="shrink-0" />
            <input
              ref={field}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search chats or projects"
              aria-label={`Search chats with ${everyone ? 'all agents' : name}`}
              className="h-full w-full min-w-0 bg-transparent text-base text-grey-900 outline-none placeholder:text-[length:calc(var(--text-base)-1px)] placeholder:text-grey-500 sm:text-sm sm:placeholder:text-[length:calc(var(--text-sm)-1px)] [&::-webkit-search-cancel-button]:hidden"
            />
            {query && (
              <button type="button" onClick={() => setQuery('')} aria-label="Clear search" className={`flex size-[24px] shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-pill)] text-grey-500 hover:bg-grey-50 hover:text-grey-950 ${ring}`}>
                <X size={14} strokeWidth={STROKE} aria-hidden />
              </button>
            )}
          </label>

          {/* What the list is narrowed to: a project chip, and while searching, whose chats. */}
          {(filterLabel || needle) && (
            <div className="flex flex-wrap items-center gap-[6px]">
              {filterLabel && !everyone && (
                <span className="flex h-[28px] items-center gap-[6px] rounded-[var(--radius-pill)] bg-grey-50 pr-[4px] pl-[10px] text-xs font-medium text-grey-900">
                  {filter !== 'none' && <Folder size={12} strokeWidth={STROKE} aria-hidden />}
                  {filterLabel}
                  <button type="button" onClick={() => setFilter(undefined)} aria-label={`Show all chats, not only ${filterLabel}`} className={`flex size-[20px] cursor-pointer items-center justify-center rounded-[var(--radius-pill)] text-grey-600 hover:bg-grey-100 hover:text-grey-950 ${ring}`}>
                    <X size={12} strokeWidth={STROKE} aria-hidden />
                  </button>
                </span>
              )}
              {needle && (
                <div role="radiogroup" aria-label="Search in" className="ml-auto flex items-center gap-[2px] rounded-[var(--radius-pill)] bg-grey-50 p-[2px] text-xs">
                  {[
                    { on: !everyone, label: name, set: false },
                    { on: everyone, label: 'All agents', set: true },
                  ].map((o) => (
                    <button key={o.label} type="button" role="radio" aria-checked={o.on} onClick={() => setEveryone(o.set)} className={`h-[24px] max-w-[140px] cursor-pointer truncate rounded-[var(--radius-pill)] px-[10px] transition-colors ${o.on ? 'bg-surface font-medium text-grey-950 shadow-[var(--shadow-resting)]' : 'text-grey-600 hover:text-grey-950'} ${ring}`}>
                      {o.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {!needle && (
            <div className="-mx-[4px]">
            <PillTabs
              label="History views"
              idPrefix="history"
              fill
              value={view}
              onChange={setView}
              tabs={[
                { id: 'recent', label: 'Recent', count: counts.recent },
                { id: 'projects', label: 'Projects', count: counts.projects },
                { id: 'routines', label: 'Routines', count: counts.routines },
              ]}
            />
            </div>
          )}
        </div>

        <div role={needle ? undefined : 'tabpanel'} aria-labelledby={needle ? undefined : `history-${view}`} className="min-h-0 flex-1 overflow-y-auto px-[8px] pt-[8px] pb-[20px] [scrollbar-width:thin]">
          {needle ? (
            <>
              <p role="status" className="px-[12px] pt-[6px] pb-[4px] text-xs text-grey-500">
                {hits.length ? (
                  <>
                    <span className="figures">{hits.length}</span> {hits.length === 1 ? 'chat' : 'chats'} match “{query.trim()}”
                  </>
                ) : (
                  <>No chats{everyone ? '' : ` with ${name}`} match “{query.trim()}”.</>
                )}
              </p>
              {hits.length > 0 && <ul className="flex flex-col gap-[4px]">{hits.map(row)}</ul>}
              {!hits.length && !everyone && (
                <button type="button" onClick={() => setEveryone(true)} className={`mx-[12px] mt-[6px] cursor-pointer rounded-[var(--radius-xs)] text-sm font-medium text-grey-950 underline-offset-4 hover:underline ${ring}`}>
                  Search all agents
                </button>
              )}
            </>
          ) : view === 'recent' ? (
            DAYS.map((d) => section(d.label, mine.filter((h) => d.test(h.thread.age ?? 0)), d.label))
          ) : view === 'projects' ? (
            projectSections()
          ) : routines.length ? (
            section(
              <>
                <Repeat size={12} strokeWidth={STROKE} aria-hidden /> Started by a routine
              </>,
              routines,
              'routines',
            )
          ) : (
            <p className="px-[24px] py-[40px] text-center text-sm/[var(--leading-relaxed)] text-grey-500">No routine runs{filterLabel ? ` in ${filterLabel}` : ''}. When {name} runs on a schedule, each run lands here as its own chat.</p>
          )}
          {!needle && view === 'recent' && mine.length === 0 && <p className="px-[24px] py-[40px] text-center text-sm text-grey-500">No chats{filterLabel ? ` in ${filterLabel}` : ''} yet.</p>}
        </div>
    </aside>
  )
}

/** What a project hands its agents: the brief, the files, and who else works in it. */
function ProjectContext({ project: p, agents }: { project: Project; agents: ChatAgent[] }) {
  const bits = [p.files ? `${p.files} ${p.files === 1 ? 'file' : 'files'}` : '', agents.length ? `Also with ${agents.map((a) => a.name.split(' - ')[0]).join(', ')}` : ''].filter(Boolean)
  if (!p.brief && !bits.length) return null
  return (
    <p className="mt-[2px] line-clamp-2 text-xs/[var(--leading-snug)] text-grey-500">
      {p.brief}
      {p.brief && bits.length > 0 && ' · '}
      {bits.join(' · ')}
    </p>
  )
}

/** A match deep in a long line would be cut off; start the line a little before it instead. */
function snippet(text: string, needle: string) {
  const at = needle ? text.toLowerCase().indexOf(needle) : -1
  return at > 36 ? `…${text.slice(at - 24).replace(/^\S*\s/, '')}` : text
}

function Mark({ text, needle }: { text: string; needle: string }) {
  if (!needle) return <>{text}</>
  const at = text.toLowerCase().indexOf(needle)
  if (at < 0) return <>{text}</>
  return (
    <>
      {text.slice(0, at)}
      <mark className="rounded-[3px] bg-caution-tint px-[1px] text-grey-950">{text.slice(at, at + needle.length)}</mark>
      {text.slice(at + needle.length)}
    </>
  )
}

/**
 * One chat: its name and time, a line of what was said, and the project or
 * routine it belongs to. An individual chat has no third line and is shorter.
 * Under a project's own heading the last line would only repeat it, so that
 * view leaves it out for every row.
 */
function HistoryRow({ hit, project, showKind, showAgent, active, working, done, needle, onSelect, onProject }: { hit: Hit; project?: Project; showKind: boolean; showAgent: boolean; active: boolean; working: boolean; done: boolean; needle: string; onSelect: () => void; onProject: (id: string) => void }) {
  const { thread: t, agent } = hit
  const belongs = chatKind(t, project)
  /** The last line: what it belongs to and, across all agents, whose it is. */
  const last = showKind && (!!belongs || showAgent)
  const kind = belongs && (
    <>
      <belongs.Icon size={13} strokeWidth={STROKE} aria-hidden className="shrink-0" />
      <span className="truncate">
        <Mark text={belongs.label} needle={project ? needle : ''} />
      </span>
    </>
  )
  return (
    <li className={`relative rounded-[var(--radius-control)] transition-colors ${active ? 'bg-surface-selected' : 'focus-within:bg-grey-50 hover:bg-grey-50'}`}>
      <button type="button" onClick={onSelect} aria-current={active ? 'page' : undefined} className={`flex w-full cursor-pointer flex-col rounded-[var(--radius-control)] px-[12px] pt-[12px] text-left ${last ? 'h-[98px]' : 'h-[66px]'} ${ring}`}>
        <span className="flex w-full items-center gap-[10px]">
          {showAgent && (agent.avatar ? <img src={agent.avatar} alt="" width={16} height={16} className="size-[16px] shrink-0 rounded-[var(--radius-pill)]" /> : <BuddyFace size="sm" className="!size-[16px] shrink-0" />)}
          <span className={`min-w-0 flex-1 truncate text-sm/[var(--leading-snug)] font-medium ${working ? 'text-working' : 'text-grey-950'}`}>
            <Mark text={t.title} needle={needle} />
            {working ? <span className="sr-only">, working</span> : done && <span className="sr-only">, done</span>}
          </span>
          {done && <DoneMark />}
          <span className="figures shrink-0 text-xs text-grey-600">{t.at}</span>
        </span>
        <span className="mt-[4px] block w-full truncate text-xs/[var(--leading-snug)] text-grey-600">{t.preview ? <Mark text={snippet(t.preview, needle)} needle={needle} /> : 'No messages yet'}</span>
      </button>
      {last && (
        <span className="pointer-events-none absolute bottom-[12px] left-[12px] flex h-[22px] max-w-[calc(100%-24px)] items-center gap-[6px] text-xs text-grey-600">
          {showAgent && (
            <>
              <span className="truncate">{agent.name.split(' - ')[0]}</span>
              {belongs && <span aria-hidden>·</span>}
            </>
          )}
          {project ? (
            <button type="button" onClick={() => onProject(project.id)} title={`Show only ${project.name}`} className={`pointer-events-auto flex h-[22px] min-w-0 cursor-pointer items-center gap-[6px] rounded-[var(--radius-pill)] border border-solid border-rule bg-surface px-[8px] text-grey-800 transition-colors hover:border-grey-400 hover:text-grey-950 ${ring}`}>
              {kind}
            </button>
          ) : (
            <span className="flex min-w-0 items-center gap-[6px]">{kind}</span>
          )}
        </span>
      )}
    </li>
  )
}
