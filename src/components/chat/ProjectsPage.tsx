import { useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronDown, FolderOpenDot, Plus, Search } from 'lucide-react'
import { Dialog, buttonPrimary, buttonQuiet } from '../settings/Dialog'
import { MenuButton, ring } from './Menu'
import { DoneMark } from './DoneMark'
import { Face, Faces, shortName } from './AgentFaces'
import { PickList } from './PickDialog'
import { updatedLabel, type ChatAgent, type Project } from '../../lib/agentChat'

const STROKE = 1.6

/**
 * Where every project is kept, from More. Search, sort, and a card each: what
 * it is for, when something last happened in it, and which agents work in it.
 */
export function ProjectsPage({ projects, agents, working, done, onOpen, onCreate }: { projects: Project[]; agents: ChatAgent[]; working: string[]; done: string[]; onOpen: (projectId: string) => void; onCreate: (name: string, brief: string, agentIds: string[]) => void }) {
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<'activity' | 'name'>('activity')
  const [creating, setCreating] = useState(false)
  const needle = query.trim().toLowerCase()

  const cards = projects
    .map((project) => {
      const threads = agents.flatMap((a) => a.threads.filter((t) => t.project === project.id))
      return {
        project,
        threads,
        members: agents.filter((a) => a.projects?.includes(project.id)),
        busy: threads.filter((t) => working.includes(t.id)).length,
        ready: threads.filter((t) => done.includes(t.id)).length,
        age: Math.min(...threads.map((t) => t.age ?? 0), 9999),
      }
    })
    .filter((c) => !needle || `${c.project.name} ${c.project.brief ?? ''} ${c.members.map(shortName).join(' ')}`.toLowerCase().includes(needle))
    .sort((a, b) => (sort === 'name' ? a.project.name.localeCompare(b.project.name) : a.age - b.age))

  return (
    <div className="min-h-0 flex-1 overflow-y-auto [scrollbar-gutter:stable] [scrollbar-width:thin]">
      <div className="mx-auto flex w-full max-w-[852px] flex-col px-[16px] pt-[8px] pb-[48px] @xl/main:pt-[16px]">
        <div className="flex items-center justify-between gap-[12px]">
          <h1 className="text-[length:var(--text-title)]/[var(--leading-snug)] font-medium text-grey-950">Projects</h1>
          <button type="button" onClick={() => setCreating(true)} className={`flex h-[36px] shrink-0 cursor-pointer items-center gap-[6px] rounded-[var(--radius-control)] bg-grey-950 pr-[14px] pl-[10px] text-sm font-medium text-white transition-colors hover:bg-grey-800 ${ring}`}>
            <Plus size={16} strokeWidth={1.8} aria-hidden />
            New project
          </button>
        </div>

        <label className="mt-[24px] flex h-[44px] items-center gap-[10px] rounded-[var(--radius-field)] border border-solid border-rule bg-surface px-[14px] transition-colors focus-within:border-grey-400">
          <Search size={18} strokeWidth={STROKE} aria-hidden className="shrink-0 text-grey-600" />
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search projects" aria-label="Search projects" className="h-full w-full min-w-0 bg-transparent text-sm text-grey-950 outline-none placeholder:text-grey-500 [&::-webkit-search-cancel-button]:hidden" />
        </label>

        <div className="mt-[12px] flex items-center justify-end gap-[6px] text-sm text-grey-600">
          Sort by
          <MenuButton
            label="Sort projects"
            title="Sort"
            buttonClass="flex h-[32px] cursor-pointer items-center gap-[4px] rounded-[var(--radius-xs)] border border-solid border-rule bg-surface pr-[8px] pl-[12px] text-sm text-grey-950 transition-colors hover:bg-grey-50"
            menuClass="top-[calc(100%+4px)] right-0"
            items={[
              { label: 'Activity', selected: sort === 'activity', onSelect: () => setSort('activity') },
              { label: 'Name', selected: sort === 'name', onSelect: () => setSort('name') },
            ]}
          >
            {sort === 'activity' ? 'Activity' : 'Name'}
            <ChevronDown size={14} strokeWidth={STROKE} aria-hidden className="text-grey-500" />
          </MenuButton>
        </div>

        <ul className="mt-[20px] grid grid-cols-1 gap-[16px] @xl/main:grid-cols-2 @xl/main:gap-[20px]">
          {cards.map(({ project, threads, members, busy, ready }) => (
            <li key={project.id}>
              <button type="button" onClick={() => onOpen(project.id)} className={`flex h-[168px] w-full min-w-0 cursor-pointer flex-col rounded-[var(--radius-field)] border border-solid border-rule bg-surface p-[20px] text-left transition-[border-color,box-shadow] hover:border-rule-strong hover:shadow-[var(--shadow-lifted)] ${ring}`}>
                <span className="flex w-full min-w-0 items-center gap-[8px]">
                  <FolderOpenDot size={18} strokeWidth={STROKE} aria-hidden className="shrink-0 text-grey-950" />
                  <span className="min-w-0 flex-1 truncate text-sm/[var(--leading-snug)] font-medium text-grey-950">{project.name}</span>
                  {busy > 0 ? (
                    <span className="figures shrink-0 text-xs text-working">{busy} working</span>
                  ) : (
                    ready > 0 && (
                      <span className="figures flex shrink-0 items-center gap-[6px] text-xs font-medium text-grey-950">
                        <DoneMark />
                        {ready} done
                      </span>
                    )
                  )}
                </span>
                <span className="mt-[8px] line-clamp-2 text-sm/[var(--leading-relaxed)] text-grey-600">{project.brief ?? <span className="text-grey-500">No instructions yet</span>}</span>
                <span className="mt-auto flex w-full min-w-0 items-center justify-between gap-[8px]">
                  <span className="figures truncate text-xs text-grey-500">
                    {threads.length ? `${threads.length} ${threads.length === 1 ? 'conversation' : 'conversations'} · ${updatedLabel(threads)}` : 'No conversations yet'}
                  </span>
                  {members.length ? <Faces agents={members} size={22} /> : <span className="shrink-0 text-xs text-grey-500">No agents</span>}
                </span>
              </button>
            </li>
          ))}
        </ul>
        {cards.length === 0 && (
          <p role="status" className="py-[48px] text-center text-sm text-grey-500">
            {needle ? `No projects match “${query.trim()}”.` : 'No projects yet.'}
          </p>
        )}
      </div>

      {creating && (
        <NewProject
          agents={agents}
          onClose={() => setCreating(false)}
          onCreate={(...args) => {
            setCreating(false)
            onCreate(...args)
          }}
        />
      )}
    </div>
  )
}

function NewProject({ agents, onCreate, onClose }: { agents: ChatAgent[]; onCreate: (name: string, brief: string, agentIds: string[]) => void; onClose: () => void }) {
  const [name, setName] = useState('')
  const [brief, setBrief] = useState('')
  const [picked, setPicked] = useState<string[]>([])
  const field = 'w-full rounded-[var(--radius-field)] border border-solid border-rule bg-surface px-[12px] text-sm text-grey-950 outline-none placeholder:text-grey-500 focus:border-grey-400'
  return createPortal(
    <div className="fixed inset-0 z-50">
      <Dialog
        title="New project"
        width={480}
        onClose={onClose}
        footer={
          <>
            <button type="button" onClick={onClose} className={`${buttonQuiet} ${ring}`}>
              Cancel
            </button>
            <button type="button" disabled={!name.trim()} onClick={() => onCreate(name.trim(), brief.trim(), picked)} className={`${buttonPrimary} ${ring}`}>
              Create project
            </button>
          </>
        }
      >
        <label className="flex flex-col gap-[6px] text-sm font-medium text-grey-950">
          Name
          <input autoFocus value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && name.trim() && onCreate(name.trim(), brief.trim(), picked)} placeholder="e.g. Spring campaign" className={`h-[44px] font-normal ${field}`} />
        </label>
        <label className="flex flex-col gap-[6px] text-sm font-medium text-grey-950">
          Instructions <span className="sr-only">(optional)</span>
          <textarea value={brief} onChange={(e) => setBrief(e.target.value)} rows={3} placeholder="What is it for? Every agent in it reads this." className={`resize-y py-[10px] leading-[var(--leading-relaxed)] font-normal ${field}`} />
        </label>
        <fieldset>
          <legend className="pb-[6px] text-sm font-medium text-grey-950">Agents</legend>
          <PickList items={agents.map((a) => ({ id: a.id, label: shortName(a), icon: <Face agent={a} size={28} /> }))} value={picked} onChange={setPicked} />
        </fieldset>
      </Dialog>
    </div>,
    document.body,
  )
}
