import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { TintIcon } from '../ui/Icon'
import { ring } from './Menu'
import type { ChatAgent, Project, Thread } from '../../lib/agentChat'
import iconSearch from '../../assets/icons/search-modal-search.svg'
import iconClose from '../../assets/icons/search-modal-close.svg'
import iconChat from '../../assets/icons/search-chat.svg'
import iconAgent from '../../assets/icons/search-agent.svg'
import iconGroup from '../../assets/icons/search-group.svg'
import iconProject from '../../assets/icons/search-project.svg'

/**
 * Search (Figma 9506:94680, states 3647:40164–40168): one box over the app
 * for every chat and project. Before anything is typed it lists what was
 * recent; the pills narrow it to one kind. Typing filters the same list as you
 * go. Individual chats are yours with Buddy, agent chats are with every other
 * agent; there are no group chats yet, so that pill says so.
 */

type Kind = 'all' | 'individual' | 'group' | 'project' | 'agent'
const KINDS: { id: Kind; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'individual', label: 'Individual Chats' },
  { id: 'group', label: 'Group Chats' },
  { id: 'project', label: 'Projects' },
  { id: 'agent', label: 'Agent Chats' },
]
const ICON: Record<Exclude<Kind, 'all'>, string> = { individual: iconChat, group: iconGroup, project: iconProject, agent: iconAgent }

type Hit = { key: string; kind: Exclude<Kind, 'all'>; title: string; at?: string; age: number; open: () => void }

/** The typed text, with what matched it a little heavier. */
function Marked({ text, needle }: { text: string; needle: string }) {
  const i = needle ? text.toLowerCase().indexOf(needle) : -1
  if (i < 0) return <>{text}</>
  return (
    <>
      {text.slice(0, i)}
      <mark className="bg-transparent font-medium text-grey-950">{text.slice(i, i + needle.length)}</mark>
      {text.slice(i + needle.length)}
    </>
  )
}

export function SearchModal({
  buddy,
  agents,
  projects,
  onOpenThread,
  onOpenProject,
  onClose,
}: {
  buddy: ChatAgent
  agents: ChatAgent[]
  projects: Project[]
  onOpenThread: (thread: Thread) => void
  onOpenProject: (projectId: string) => void
  onClose: () => void
}) {
  const [kind, setKind] = useState<Kind>('all')
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const needle = query.trim().toLowerCase()

  /* Everything that can be found, newest first. */
  const everything = useMemo<Hit[]>(() => {
    const chats = (agent: ChatAgent, k: 'individual' | 'agent') =>
      agent.threads.filter((t) => !t.incognito).map<Hit>((t) => ({ key: `${agent.id}:${t.id}`, kind: k, title: t.title, at: t.at, age: t.age ?? 99, open: () => onOpenThread(t) }))
    const filed = [buddy, ...agents].flatMap((a) => a.threads)
    const work = projects.map<Hit>((p) => {
      const latest = filed.filter((t) => t.project === p.id).sort((a, b) => (a.age ?? 99) - (b.age ?? 99))[0]
      return { key: `project:${p.id}`, kind: 'project', title: p.name, at: latest?.at, age: latest?.age ?? 99, open: () => onOpenProject(p.id) }
    })
    return [...chats(buddy, 'individual'), ...agents.flatMap((a) => chats(a, 'agent')), ...work].sort((a, b) => a.age - b.age)
  }, [buddy, agents, projects, onOpenThread, onOpenProject])

  const hits = everything.filter((h) => (kind === 'all' || h.kind === kind) && (!needle || h.title.toLowerCase().includes(needle)))
  const label = KINDS.find((k) => k.id === kind)!.label
  const heading = needle ? (kind === 'all' ? 'Results' : `${label} results`) : kind === 'all' ? 'Recent' : `Recent ${label}`

  useEffect(() => setActive(0), [kind, needle])
  useEffect(() => {
    input.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      onClose()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [onClose])
  useEffect(() => {
    list.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [active])

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.nativeEvent.isComposing || !hits.length) return
    if (e.key === 'ArrowDown') setActive((i) => (i + 1) % hits.length)
    else if (e.key === 'ArrowUp') setActive((i) => (i - 1 + hits.length) % hits.length)
    else if (e.key === 'Enter') hits[active]?.open()
    else return
    e.preventDefault()
  }

  const empty =
    kind === 'group' && !everything.some((h) => h.kind === 'group')
      ? { title: 'No group chats yet', body: 'Chats you share with teammates will show up here.' }
      : { title: `Nothing matches “${query.trim()}”`, body: kind === 'all' ? 'Try another word, or check the spelling.' : `Try another word, or search All instead of ${label}.` }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-grey-950/25 px-[12px] pt-[max(12px,min(112px,10dvh))] pb-[12px]" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label="Search" className="menu-pop flex h-[min(856px,calc(100dvh-max(12px,min(112px,10dvh))-12px))] w-full max-w-[744px] flex-col overflow-hidden rounded-[var(--radius-field)] bg-surface shadow-[var(--shadow-lifted)]">
        {/* The box itself: what you type filters everything below. */}
        <label className="flex shrink-0 items-center gap-[12px] border-b border-solid border-rule py-[16px] pr-[16px] pl-[24px] max-[559px]:pl-[16px]">
          <TintIcon src={iconSearch} size={20} className="shrink-0 text-grey-900" />
          <input
            ref={input}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Search..."
            aria-label="Search chats and projects"
            aria-controls="search-results"
            aria-activedescendant={hits[active] ? `search-hit-${active}` : undefined}
            className="h-[24px] min-w-0 flex-1 bg-transparent text-base text-grey-950 outline-none placeholder:text-grey-500 sm:text-sm [&::-webkit-search-cancel-button]:hidden"
          />
          <button type="button" onClick={onClose} aria-label="Close search" title="Close (Esc)" className={`flex size-[32px] shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-pill)] text-grey-500 transition-colors hover:bg-grey-50 hover:text-grey-950 ${ring}`}>
            <TintIcon src={iconClose} size={24} />
          </button>
        </label>

        <div className="flex min-h-0 flex-1 flex-col gap-[32px] p-[24px] max-[559px]:gap-[24px] max-[559px]:p-[16px]">
          <div role="group" aria-label="Show" className="-mx-[24px] flex shrink-0 gap-[8px] overflow-x-auto px-[24px] [scrollbar-width:none] max-[559px]:-mx-[16px] max-[559px]:px-[16px]">
            {KINDS.map((k) => {
              const on = k.id === kind
              return (
                <button
                  key={k.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => {
                    setKind(k.id)
                    input.current?.focus()
                  }}
                  className={`flex h-[37px] shrink-0 cursor-pointer items-center rounded-[var(--radius-pill)] border border-solid px-[20px] text-sm whitespace-nowrap transition-colors ${on ? 'border-grey-950 bg-grey-950 text-white' : 'border-rule bg-grey-50 text-grey-950 hover:bg-grey-100'} ${ring}`}
                >
                  {k.label}
                </button>
              )
            })}
          </div>

          <section aria-labelledby="search-heading" className="flex min-h-0 flex-1 flex-col gap-[16px]">
            <h2 id="search-heading" className="shrink-0 text-sm/[var(--leading-tight)] font-semibold text-grey-900">
              {heading}
            </h2>
            {hits.length ? (
              <ul ref={list} id="search-results" role="listbox" aria-label={heading} className="-mx-[8px] flex min-h-0 flex-1 flex-col gap-[8px] overflow-y-auto px-[8px] [scrollbar-width:thin]">
                {hits.map((h, i) => (
                  <li key={h.key} role="presentation">
                    <button
                      id={`search-hit-${i}`}
                      data-index={i}
                      type="button"
                      role="option"
                      aria-selected={i === active}
                      tabIndex={-1}
                      onClick={h.open}
                      onPointerMove={() => setActive(i)}
                      className={`-mx-[8px] flex w-[calc(100%+16px)] cursor-pointer items-center gap-[16px] rounded-[var(--radius-xs)] px-[8px] py-[8px] text-left transition-colors ${i === active ? 'bg-grey-50' : ''}`}
                    >
                      <span className="flex min-w-0 flex-1 items-center gap-[12px]">
                        <TintIcon src={ICON[h.kind]} size={16} className="shrink-0 text-grey-900" />
                        <span className="min-w-0 truncate text-sm/[var(--leading-relaxed)] text-grey-900">
                          <Marked text={h.title} needle={needle} />
                        </span>
                      </span>
                      {h.at && <span className="figures shrink-0 text-sm/[var(--leading-relaxed)] text-grey-900">{h.at}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <div role="status" className="flex flex-col gap-[4px] pt-[8px]">
                <p className="text-sm font-medium text-grey-950">{empty.title}</p>
                <p className="text-sm text-grey-500">{empty.body}</p>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>,
    document.body,
  )
}
