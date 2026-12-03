import { useState } from 'react'
import { FolderOpenDot, Plus } from 'lucide-react'
import { Dialog, buttonPrimary, buttonQuiet } from '../settings/Dialog'
import { ring } from './Menu'
import type { ChatAgent, Project } from '../../lib/agentChat'

/**
 * Which workspace projects an agent works in. Projects belong to the
 * workspace, so one project can be assigned to several agents; each agent
 * keeps its own chats inside it. Unticking a project never deletes chats:
 * they move back to sit loose under the agent, and the row says so first.
 */
export function AssignProjects({
  agent,
  agents,
  projects,
  onSave,
  onClose,
}: {
  agent: ChatAgent
  /** Every agent, to say who else is in each project. */
  agents: ChatAgent[]
  projects: Project[]
  onSave: (assigned: string[], created: Project[]) => void
  onClose: () => void
}) {
  const [picked, setPicked] = useState<string[]>(agent.projects ?? [])
  const [created, setCreated] = useState<Project[]>([])
  const [adding, setAdding] = useState(false)
  const all = [...projects, ...created]
  const short = agent.name.split(' - ')[0]

  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]))

  function create(value: string) {
    const name = value.trim()
    setAdding(false)
    if (!name) return
    const existing = all.find((p) => p.name.toLowerCase() === name.toLowerCase())
    if (existing) {
      if (!picked.includes(existing.id)) toggle(existing.id)
      return
    }
    const fresh = { id: `project-${Date.now()}`, name }
    setCreated((c) => [...c, fresh])
    setPicked((p) => [...p, fresh.id])
  }

  return (
    <div className="fixed inset-0 z-50">
      <Dialog
        title={`Projects for ${short}`}
        subtitle={`Pick the projects ${short} works in. Its chats can then be filed under them. A project can be shared with other agents.`}
        width={480}
        onClose={onClose}
        footer={
          <>
            <button type="button" onClick={onClose} className={`${buttonQuiet} ${ring}`}>
              Cancel
            </button>
            <button type="button" onClick={() => onSave(picked, created)} className={`${buttonPrimary} ${ring}`}>
              Save
            </button>
          </>
        }
      >
        <fieldset className="flex flex-col">
          <legend className="sr-only">Projects</legend>
          <ul className="-mx-[8px] flex max-h-[320px] flex-col gap-[2px] overflow-y-auto [scrollbar-width:thin]">
            {all.map((p) => {
              const on = picked.includes(p.id)
              const chats = agent.threads.filter((t) => t.project === p.id).length
              const others = agents.filter((a) => a.id !== agent.id && a.projects?.includes(p.id)).map((a) => a.name.split(' - ')[0])
              const leaving = !on && chats > 0
              const meta = leaving
                ? `${chats} ${chats === 1 ? 'task stays' : 'tasks stay'} there, marked as from a former member`
                : [chats > 0 && `${chats} ${chats === 1 ? 'chat' : 'chats'}`, others.length > 0 && `Also with ${others.join(', ')}`].filter(Boolean).join(' · ')
              return (
                <li key={p.id}>
                  <label className="flex min-h-[52px] cursor-pointer items-center gap-[12px] rounded-[var(--radius-xs)] px-[8px] py-[6px] transition-colors hover:bg-grey-50 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-grey-900">
                    <input type="checkbox" checked={on} onChange={() => toggle(p.id)} className="size-[16px] shrink-0 cursor-pointer accent-grey-950 outline-none" />
                    <FolderOpenDot size={18} strokeWidth={1.6} aria-hidden className="shrink-0 text-grey-600" />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-sm font-medium text-grey-950">{p.name}</span>
                      {meta && <span className={`truncate text-xs/[var(--leading-snug)] ${leaving ? 'text-alert' : 'text-grey-500'}`}>{meta}</span>}
                    </span>
                  </label>
                </li>
              )
            })}
          </ul>
        </fieldset>

        {adding ? (
          <input
            autoFocus
            placeholder="Project name"
            aria-label="New project name"
            onBlur={(e) => create(e.currentTarget.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') create(e.currentTarget.value)
              if (e.key === 'Escape') {
                e.stopPropagation()
                setAdding(false)
              }
            }}
            className="h-[40px] w-full rounded-[var(--radius-xs)] border border-solid border-grey-400 bg-surface px-[12px] text-sm text-grey-950 outline-none placeholder:text-grey-500"
          />
        ) : (
          <button type="button" onClick={() => setAdding(true)} className={`-mx-[8px] flex h-[40px] cursor-pointer items-center gap-[12px] self-start rounded-[var(--radius-xs)] px-[8px] text-sm font-medium text-grey-900 transition-colors hover:bg-grey-50 hover:text-grey-950 ${ring}`}>
            <Plus size={18} strokeWidth={1.6} aria-hidden />
            New project
          </button>
        )}
      </Dialog>
    </div>
  )
}
