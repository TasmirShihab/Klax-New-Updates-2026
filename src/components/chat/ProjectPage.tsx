import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { ChevronDown, Ellipsis, FileText, FolderOpenDot, Pencil, Plus, Users, X } from 'lucide-react'
import { Dialog, buttonOutline, buttonPrimary, buttonQuiet } from '../settings/Dialog'
import { MenuButton, ring } from './Menu'
import { ChatComposer } from './ChatComposer'
import { DoneMark } from './DoneMark'
import { Face, Faces, shortName } from './AgentFaces'
import { PickDialog } from './PickDialog'
import { ItemIcon, Status } from './ThreadIndex'
import { PillTabs } from '../ui/PillTabs'
import { WorkingLine } from './WorkingLine'
import { DEFAULT_STEPS, SKILL_LIBRARY, byRecent, updatedLabel, type ChatAgent, type Project, type Thread } from '../../lib/agentChat'
import { member } from '../../lib/plans'
import type { IndexItem } from '../../lib/conversationIndex'

const STROKE = 1.6

type Props = {
  project: Project
  /** Who the box is for; a conversation started here is with them, and in their chats too. */
  agent: ChatAgent
  onAgent: (id: string) => void
  /** Everyone who could be in a project, Buddy included. */
  agents: ChatAgent[]
  working: string[]
  /** Finished since you last looked. */
  done: string[]
  models: string[]
  /** Where the page's own actions go in the header. */
  actions: HTMLElement | null
  onSelect: (thread: Thread) => void
  /** Everything in every agent's conversation; the page keeps what is filed in this project. */
  feed: IndexItem[]
  /** Opens the item's conversation at the point it is in. */
  onJump: (item: IndexItem) => void
  onStart: (text: string) => void
  onNewChat: (agent: ChatAgent) => void
  onUpdate: (patch: Partial<Project>) => void
  /** Which agents are in the project. One that leaves keeps its tasks here, marked as from a former member. */
  onMembers: (ids: string[]) => void
  onRenameThread: (id: string, title: string) => void
  /** Takes a conversation out of the project; it stays with its agent. */
  onMoveOut: (id: string) => void
  onDeleteThread: (id: string) => void
}

/**
 * A project's page: its name, the box that starts a conversation in it, what it
 * hands its agents (instructions, files, skills) and who they are, then what is
 * filed in it from every agent's conversation: tasks, files and approvals,
 * newest first. Each one opens its agent's conversation at that point. A task
 * is in one project at most; an agent that has left keeps its tasks here,
 * marked as from a former member. An agent that is in the project but has no
 * tasks here yet is listed after them, so you can see it is already added.
 */
export function ProjectPage({ project, agent, onAgent, agents, working, done, models, actions, onSelect, feed, onJump, onStart, onNewChat, onUpdate, onMembers, onRenameThread, onMoveOut, onDeleteThread }: Props) {
  const [renaming, setRenaming] = useState(false)
  const [open, setOpen] = useState<'instructions' | 'files' | 'skills' | 'agents' | null>(null)
  const [only, setOnly] = useState<string | null>(null)
  const [view, setView] = useState<'all' | IndexItem['kind']>('all')
  const close = () => setOpen(null)

  const inProject = (a: ChatAgent) => a.threads.filter((t) => t.project === project.id)
  const members = agents.filter((a) => a.projects?.includes(project.id))
  const everything = agents.flatMap((a) => inProject(a).map((thread) => ({ thread, agent: a }))).sort((x, y) => byRecent(x.thread, y.thread))
  const talking = agents.filter((a) => inProject(a).length > 0)
  const quiet = members.filter((a) => inProject(a).length === 0)
  const filter = only && (talking.some((a) => a.id === only) || quiet.some((a) => a.id === only)) ? only : null
  const rows = everything.filter((r) => !filter || r.agent.id === filter)
  const quietRows = quiet.filter((a) => !filter || a.id === filter)
  /** Files and approvals, by task; the newest in a task first. */
  const under = (id: string) => feed.filter((i) => i.thread.id === id && i.kind !== 'tasks').reverse()
  const flat = (kind: IndexItem['kind']) => rows.flatMap((r) => under(r.thread.id).filter((i) => i.kind === kind))
  const counts = { tasks: rows.length, files: flat('files').length, approvals: flat('approvals').length }
  const former = (a: ChatAgent) => !a.projects?.includes(project.id)
  const files = project.fileNames ?? []
  const skills = project.skills ?? []
  const chooser = members.length ? members : [agent]
  const updated = updatedLabel(everything.map((r) => r.thread))

  function commitName(value: string) {
    const next = value.trim()
    if (next && next !== project.name) onUpdate({ name: next })
    setRenaming(false)
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {actions &&
        createPortal(
          <>
            <button type="button" className={`flex h-[34px] shrink-0 cursor-pointer items-center gap-[6px] rounded-[var(--radius-card)] border-[0.25px] border-solid border-grey-200 bg-surface px-[12px] text-sm text-grey-950 transition-colors hover:bg-grey-50 ${ring}`}>
              <Users size={16} strokeWidth={STROKE} aria-hidden />
              <span className="hidden @xl/main:inline">Share</span>
              <span className="sr-only @xl/main:hidden">Share</span>
            </button>
            <MenuButton
              label={`Options for ${project.name}`}
              title="Options"
              buttonClass="flex size-[34px] cursor-pointer items-center justify-center rounded-[var(--radius-card)] border-[0.25px] border-solid border-grey-200 bg-surface text-grey-950 transition-colors hover:bg-grey-50"
              menuClass="top-[calc(100%+6px)] right-0"
              items={[
                { label: 'Rename project', onSelect: () => setRenaming(true) },
                { label: 'Edit instructions', onSelect: () => setOpen('instructions') },
                { label: 'Add agents', onSelect: () => setOpen('agents') },
              ]}
            >
              <Ellipsis size={18} strokeWidth={STROKE} aria-hidden />
            </MenuButton>
          </>,
          actions,
        )}

      <div className="min-h-0 flex-1 overflow-y-auto [scrollbar-gutter:stable] [scrollbar-width:thin]">
        <div className="mx-auto flex w-full max-w-[800px] flex-col px-[16px] pt-[20px] pb-[40px] @xl/main:pt-[64px]">
          <header className="flex flex-col items-center text-center">
            <span className="flex size-[48px] items-center justify-center rounded-[var(--radius-field)] bg-grey-50 text-grey-950">
              <FolderOpenDot size={24} strokeWidth={STROKE} aria-hidden />
            </span>
            {renaming ? (
              <input
                autoFocus
                defaultValue={project.name}
                aria-label="Project name"
                onFocus={(e) => e.currentTarget.select()}
                onBlur={(e) => commitName(e.currentTarget.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitName(e.currentTarget.value)
                  if (e.key === 'Escape') setRenaming(false)
                }}
                className="mt-[12px] h-[34px] w-full max-w-[320px] rounded-[var(--radius-xs)] border border-solid border-grey-400 bg-surface px-[8px] text-center text-[length:var(--text-lg)] font-medium text-grey-950 outline-none"
              />
            ) : (
              <h1 onDoubleClick={() => setRenaming(true)} title="Double-click to rename" className="mt-[12px] flex min-h-[34px] max-w-full items-center text-[length:var(--text-lg)]/[var(--leading-snug)] font-medium text-grey-950 select-none">
                <span className="truncate">{project.name}</span>
              </h1>
            )}
            <p className="text-xs/[var(--leading-snug)] text-grey-500">
              Created by {member.name}
              {updated && ` · ${updated}`}
            </p>
          </header>

          <div className="mt-[24px]">
            <div className="relative z-10">
              <ChatComposer key={project.id} recipient={agent.name} models={models} defaultModel={agent.model} projects={[]} showProject={false} lifted placeholder={`Start a conversation in ${project.name}`} onSend={onStart} />
            </div>
            {/* Who answers, and who else is in the project: tucked under the box. */}
            <div className="-mt-[14px] flex h-[54px] items-center gap-[8px] rounded-b-[var(--radius-chat)] bg-grey-50 pt-[14px] pr-[8px] pl-[14px]">
              <span className="shrink-0 text-sm text-grey-600">Talk to</span>
              <MenuButton
                label={`Talking to ${agent.name}. Change agent`}
                title="Change agent"
                buttonClass="flex h-[30px] min-w-0 max-w-[220px] cursor-pointer items-center gap-[6px] rounded-[var(--radius-xs)] px-[6px] text-sm font-medium text-grey-950 transition-colors hover:bg-grey-100"
                menuClass="top-[calc(100%+6px)] left-0"
                items={[
                  ...chooser.map((a) => ({ label: shortName(a), icon: <Face agent={a} size={20} />, selected: a.id === agent.id, onSelect: () => onAgent(a.id) })),
                  { label: 'Add agents', icon: <Plus size={16} strokeWidth={STROKE} aria-hidden />, divided: true, onSelect: () => setOpen('agents') },
                ]}
              >
                <Face agent={agent} size={20} />
                <span className="truncate">{shortName(agent)}</span>
                <ChevronDown size={14} strokeWidth={STROKE} aria-hidden className="shrink-0 text-grey-500" />
              </MenuButton>
              <span className="flex-1" />
              <span className="hidden @md/main:block">
                <Faces agents={members.filter((a) => a.id !== agent.id)} size={20} edge="border-grey-50" />
              </span>
              <button type="button" onClick={() => setOpen('agents')} aria-label="Add agents to this project" title="Add agents" className={`flex size-[30px] shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-xs)] text-grey-600 transition-colors hover:bg-grey-100 hover:text-grey-950 ${ring}`}>
                <Plus size={16} strokeWidth={STROKE} aria-hidden />
              </button>
            </div>
          </div>

          <ul className="mt-[24px] grid grid-cols-2 gap-[8px] @xl/main:gap-[12px]">
            <Card title="Instructions" action={<Pencil size={16} strokeWidth={STROKE} aria-hidden />} onClick={() => setOpen('instructions')} line={project.brief ?? 'Say what this project is for and how to work in it.'} foot={project.brief ? 'Every agent here reads these' : 'None yet'} />
            <Card title="Files" action={<Plus size={16} strokeWidth={STROKE} aria-hidden />} onClick={() => setOpen('files')} icon={files.length > 0 && <FileText size={14} strokeWidth={STROKE} aria-hidden className="shrink-0 text-grey-600" />} line={files[0] ?? 'Start by attaching files to your project.'} more={files.length > 1 ? `+${files.length - 1}` : undefined} foot={`${files.length} ${files.length === 1 ? 'file' : 'files'}`} />
            <Card title="Skills" action={<Plus size={16} strokeWidth={STROKE} aria-hidden />} onClick={() => setOpen('skills')} line={skills.length ? skills.join(', ') : 'Add skills every agent here can use.'} foot={`${skills.length} ${skills.length === 1 ? 'skill' : 'skills'}`} />
            <Card title="Agents" action={<Plus size={16} strokeWidth={STROKE} aria-hidden />} onClick={() => setOpen('agents')} icon={members.length > 0 && <Faces agents={members} size={18} />} line={members.length ? members.map(shortName).join(', ') : 'Add the agents that work on this.'} foot={`${members.length} ${members.length === 1 ? 'agent' : 'agents'}${quiet.length ? ` · ${quiet.length} with no conversations yet` : ''}`} />
          </ul>

          <section aria-labelledby="project-feed" className="mt-[32px]">
            <div className="flex h-[32px] items-center justify-between gap-[8px]">
              <h2 id="project-feed" className="text-sm font-medium text-grey-950">
                In this project <span className="figures font-normal text-grey-500">{everything.length}</span>
              </h2>
              {talking.length + quiet.length > 1 && (
                <MenuButton
                  label="Show work from"
                  title="Filter by agent"
                  buttonClass="-mr-[8px] flex h-[32px] cursor-pointer items-center gap-[4px] rounded-[var(--radius-xs)] px-[8px] text-sm text-grey-600 transition-colors hover:bg-grey-50 hover:text-grey-950"
                  menuClass="top-[calc(100%+4px)] right-0"
                  items={[
                    { label: 'All agents', selected: !filter, onSelect: () => setOnly(null) },
                    ...[...talking, ...quiet].map((a) => ({ label: former(a) ? `${shortName(a)} (former member)` : shortName(a), icon: <Face agent={a} size={20} />, selected: filter === a.id, onSelect: () => setOnly(a.id) })),
                  ]}
                >
                  {filter ? shortName(agents.find((a) => a.id === filter)!) : 'All agents'}
                  <ChevronDown size={14} strokeWidth={STROKE} aria-hidden />
                </MenuButton>
              )}
            </div>
            <div className="mt-[8px] flex">
              <PillTabs
                label="Show"
                idPrefix="project-feed"
                panelId="project-feed-list"
                value={view}
                onChange={setView}
                tabs={[
                  { id: 'all', label: 'All' },
                  { id: 'tasks', label: 'Tasks', count: counts.tasks },
                  { id: 'files', label: 'Files', count: counts.files },
                  { id: 'approvals', label: 'Approvals', count: counts.approvals },
                ]}
              />
            </div>
            <div id="project-feed-list" role="tabpanel" aria-labelledby={`project-feed-${view}`}>
              {view === 'all' || view === 'tasks' ? (
                <>
                  <ul className="mt-[4px]">
                    {rows.map(({ thread, agent: a }) => (
                      <Row key={thread.id} thread={thread} agent={a} former={former(a)} busy={working.includes(thread.id)} ready={done.includes(thread.id)} onOpen={() => onSelect(thread)} onRename={(t) => onRenameThread(thread.id, t)} onMoveOut={() => onMoveOut(thread.id)} onDelete={() => onDeleteThread(thread.id)}>
                        {view === 'all' && under(thread.id).length > 0 && (
                          <ul aria-label={`Shared in ${thread.title}`} className="flex flex-wrap gap-[6px] pb-[12px] pl-[40px]">
                            {under(thread.id).map((item) => (
                              <li key={item.key} className="min-w-0">
                                <button type="button" onClick={() => onJump(item)} title={`Go to ${item.title} in the conversation`} className={`flex h-[28px] max-w-[260px] cursor-pointer items-center gap-[6px] rounded-[var(--radius-pill)] border border-solid border-rule bg-surface px-[10px] text-xs text-grey-900 transition-colors hover:border-rule-strong hover:text-grey-950 ${ring}`}>
                                  <span className="shrink-0 text-grey-600">
                                    <ItemIcon item={item} size={13} />
                                  </span>
                                  <span className="truncate">{item.title}</span>
                                  {item.kind === 'approvals' && <span className="shrink-0 text-grey-500">· {item.status === 'approved' ? 'Approved' : item.status === 'declined' ? 'Declined' : 'Waiting'}</span>}
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                      </Row>
                    ))}
                    {quietRows.map((a) => (
                      <li key={a.id} className="border-b border-solid border-rule">
                        <button type="button" onClick={() => onNewChat(a)} title={`Start a task with ${shortName(a)}`} className={`group/quiet flex h-[60px] w-full min-w-0 cursor-pointer items-center gap-[12px] rounded-[var(--radius-xs)] px-[4px] text-left ${ring}`}>
                          <Face agent={a} className="opacity-60" />
                          <span className="min-w-0 flex-1 truncate text-sm text-grey-600">
                            {shortName(a)} <span className="text-grey-500">is added · no tasks here yet</span>
                          </span>
                          <span className="shrink-0 text-xs text-grey-600 group-hover/quiet:text-grey-950 group-hover/quiet:underline">Start one</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                  {rows.length + quietRows.length === 0 && (
                    <p className="py-[24px] text-center text-sm/[var(--leading-relaxed)] text-grey-500">Nothing here yet. Start a task above{members.length ? '' : ', or add agents first'}.</p>
                  )}
                </>
              ) : (
                <>
                  <ul className="mt-[4px]">
                    {flat(view).map((item) => (
                      <li key={item.key} className="border-b border-solid border-rule">
                        <button type="button" onClick={() => onJump(item)} className={`flex h-[60px] w-full min-w-0 cursor-pointer items-center gap-[12px] rounded-[var(--radius-xs)] px-[4px] text-left transition-colors hover:bg-grey-50 ${ring}`}>
                          <span className="flex size-[24px] shrink-0 items-center justify-center text-grey-600">
                            <ItemIcon item={item} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm/[var(--leading-snug)] text-grey-950">{item.title}</span>
                            <span className="block truncate text-xs/[var(--leading-snug)] text-grey-500">
                              {shortName(item.agent)}
                              {former(item.agent) && ' (former member)'} · {item.kind === 'approvals' ? item.meta : item.thread.title}
                            </span>
                          </span>
                          {item.kind === 'approvals' ? <Status status={item.status} /> : <Face agent={item.agent} size={20} />}
                        </button>
                      </li>
                    ))}
                  </ul>
                  {flat(view).length === 0 && <p className="py-[24px] text-center text-sm/[var(--leading-relaxed)] text-grey-500">{view === 'files' ? 'No files shared in this project yet.' : 'No approvals in this project.'}</p>}
                </>
              )}
            </div>
          </section>
        </div>
      </div>
      <p className="shrink-0 px-[40px] py-[12px] text-center text-xs/[var(--leading-snug)] text-grey-500">Klax can make mistakes. Check important info.</p>

      {open === 'instructions' && <Instructions value={project.brief ?? ''} onClose={close} onSave={(brief) => (onUpdate({ brief: brief || undefined }), close())} />}
      {open === 'files' && <Files names={files} onClose={close} onChange={(names) => onUpdate({ fileNames: names, files: names.length || undefined })} />}
      {open === 'skills' && (
        <PickDialog
          title="Skills"
          subtitle={`What every agent can do in ${project.name}.`}
          items={[...SKILL_LIBRARY.map((s) => ({ id: s.name, label: s.name, meta: s.about })), ...skills.filter((n) => !SKILL_LIBRARY.some((s) => s.name === n)).map((n) => ({ id: n, label: n, meta: 'Learned from your edits' }))]}
          value={skills}
          onClose={close}
          onSave={(ids) => {
            onUpdate({ skills: ids.length ? ids : undefined })
            close()
          }}
        />
      )}
      {open === 'agents' && (
        <PickDialog
          title="Agents"
          subtitle={`Who works in ${project.name}. Their tasks here are in their own conversations too.`}
          items={agents.map((a) => {
            const n = inProject(a).length
            return { id: a.id, label: shortName(a), icon: <Face agent={a} size={28} />, meta: n ? `${n} ${n === 1 ? 'task' : 'tasks'} here${a.projects?.includes(project.id) ? '' : ' · former member'}` : a.projects?.includes(project.id) ? 'Added · no tasks yet' : a.about, leaving: n ? `${n} ${n === 1 ? 'task stays' : 'tasks stay'} here, marked as from a former member` : undefined }
          })}
          value={members.map((a) => a.id)}
          onClose={close}
          onSave={(ids) => {
            onMembers(ids)
            close()
          }}
        />
      )}
    </div>
  )
}

/** One thing the project hands its agents: opens to be edited. */
function Card({ title, action, icon, line, more, foot, onClick }: { title: string; action: ReactNode; icon?: ReactNode; line: string; more?: string; foot: string; onClick: () => void }) {
  return (
    <li className="min-w-0">
      <button type="button" onClick={onClick} className={`group/card flex h-[96px] w-full cursor-pointer flex-col rounded-[var(--radius-field)] border border-solid border-rule bg-surface px-[12px] py-[12px] text-left transition-colors hover:border-rule-strong @xl/main:px-[16px] ${ring}`}>
        <span className="flex w-full items-center justify-between gap-[8px] text-sm/[var(--leading-snug)] font-medium text-grey-950">
          {title}
          <span className="text-grey-500 transition-colors group-hover/card:text-grey-950">{action}</span>
        </span>
        <span className="mt-[6px] flex w-full min-w-0 items-center gap-[6px] text-xs/[var(--leading-snug)] text-grey-600">
          {icon}
          <span className="truncate">{line}</span>
          {more && <span className="figures shrink-0">{more}</span>}
        </span>
        <span className="mt-auto w-full truncate text-xs/[var(--leading-snug)] text-grey-500">{foot}</span>
      </button>
    </li>
  )
}

/** A task in the project: who with, its name, and how it stands. What it shared comes under it. */
function Row({ thread: t, agent, former, busy, ready, onOpen, onRename, onMoveOut, onDelete, children }: { thread: Thread; agent: ChatAgent; former: boolean; busy: boolean; ready: boolean; onOpen: () => void; onRename: (title: string) => void; onMoveOut: () => void; onDelete: () => void; children?: ReactNode }) {
  const [editing, setEditing] = useState(false)
  function commit(value: string) {
    const next = value.trim()
    if (next && next !== t.title) onRename(next)
    setEditing(false)
  }
  if (editing)
    return (
      <li className="flex h-[61px] items-center gap-[12px] border-b border-solid border-rule px-[4px]">
        <Face agent={agent} />
        <input
          autoFocus
          defaultValue={t.title}
          aria-label="Conversation name"
          onFocus={(e) => e.currentTarget.select()}
          onBlur={(e) => commit(e.currentTarget.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commit(e.currentTarget.value)
            if (e.key === 'Escape') setEditing(false)
          }}
          className="h-[36px] min-w-0 flex-1 rounded-[var(--radius-xs)] border border-solid border-grey-400 bg-surface px-[8px] text-sm text-grey-950 outline-none"
        />
      </li>
    )
  return (
    <li className="group/row relative border-b border-solid border-rule">
      <button type="button" onClick={onOpen} title={`${t.title} · ${shortName(agent)}`} className={`flex h-[60px] w-full min-w-0 cursor-pointer items-center gap-[12px] rounded-[var(--radius-xs)] px-[4px] text-left transition-colors group-hover/row:bg-grey-50 [@media(hover:none)]:pr-[40px] ${ring}`}>
        <Face agent={agent} />
        <span className="min-w-0 flex-1 truncate text-sm text-grey-950">
          {t.title}
          {former && <span className="text-grey-500"> · {shortName(agent)}, former member</span>}
          {ready && <span className="sr-only">, done</span>}
        </span>
        <span className="flex shrink-0 items-center gap-[8px] text-xs text-grey-500 group-focus-within/row:invisible group-hover/row:invisible [@media(hover:none)]:visible!">
          {busy ? (
            <span className="max-w-[150px]">
              <span className="text-working @xl/main:hidden">Working</span>
              <span className="sr-only hidden @xl/main:inline">Working</span>
              <span aria-hidden className="hidden @xl/main:block">
                <WorkingLine steps={agent.steps ?? DEFAULT_STEPS} />
              </span>
            </span>
          ) : (
            <>
              {ready && <DoneMark />}
              <span className="hidden max-w-[120px] truncate @xl/main:inline">{shortName(agent)}</span>
              <span className="figures">{t.at}</span>
            </>
          )}
        </span>
      </button>
      <div className="absolute top-[14px] right-[4px] opacity-0 group-focus-within/row:opacity-100 group-hover/row:opacity-100 [@media(hover:none)]:opacity-100">
        <MenuButton
          label={`Options for ${t.title}`}
          title="Options"
          buttonClass="flex size-[32px] cursor-pointer items-center justify-center rounded-[var(--radius-xs)] text-grey-600 transition-colors hover:bg-grey-200/60 hover:text-grey-950"
          menuClass="top-[calc(100%+4px)] right-0"
          items={[
            { label: 'Rename', onSelect: () => setEditing(true) },
            { label: 'Remove from project', onSelect: onMoveOut },
            { label: 'Delete chat', onSelect: onDelete, danger: true },
          ]}
        >
          <Ellipsis size={16} strokeWidth={STROKE} aria-hidden />
        </MenuButton>
      </div>
      {children}
    </li>
  )
}

function Instructions({ value, onSave, onClose }: { value: string; onSave: (brief: string) => void; onClose: () => void }) {
  const [text, setText] = useState(value)
  const field = useRef<HTMLTextAreaElement>(null)
  useEffect(() => field.current?.focus(), [])
  return createPortal(
    <div className="fixed inset-0 z-50">
      <Dialog
        title="Instructions"
        subtitle="Every agent in this project reads these before each conversation."
        width={520}
        onClose={onClose}
        footer={
          <>
            <button type="button" onClick={onClose} className={`${buttonQuiet} ${ring}`}>
              Cancel
            </button>
            <button type="button" onClick={() => onSave(text.trim())} className={`${buttonPrimary} ${ring}`}>
              Save
            </button>
          </>
        }
      >
        <textarea ref={field} value={text} onChange={(e) => setText(e.target.value)} rows={6} aria-label="Instructions" placeholder="e.g. Goal, audience, tone, what to avoid" className="w-full resize-y rounded-[var(--radius-field)] border border-solid border-rule bg-surface px-[12px] py-[10px] text-sm/[var(--leading-relaxed)] text-grey-950 outline-none placeholder:text-grey-500 focus:border-grey-400" />
      </Dialog>
    </div>,
    document.body,
  )
}

function Files({ names, onChange, onClose }: { names: string[]; onChange: (names: string[]) => void; onClose: () => void }) {
  const input = useRef<HTMLInputElement>(null)
  return createPortal(
    <div className="fixed inset-0 z-50">
      <Dialog
        title="Files"
        subtitle="Every conversation in this project can read them."
        width={440}
        onClose={onClose}
        footer={
          <>
            <button type="button" onClick={() => input.current?.click()} className={`${buttonOutline} mr-auto ${ring}`}>
              Add files
            </button>
            <button type="button" onClick={onClose} className={`${buttonPrimary} ${ring}`}>
              Done
            </button>
          </>
        }
      >
        <input ref={input} type="file" multiple className="hidden" onChange={(e) => {
          onChange([...names, ...[...(e.target.files ?? [])].map((f) => f.name).filter((n) => !names.includes(n))])
          e.target.value = ''
        }} />
        {names.length ? (
          <ul className="-mx-[8px] flex max-h-[320px] flex-col gap-[2px] overflow-y-auto [scrollbar-width:thin]">
            {names.map((n) => (
              <li key={n} className="flex h-[44px] items-center gap-[12px] rounded-[var(--radius-xs)] pr-[4px] pl-[8px] hover:bg-grey-50">
                <FileText size={18} strokeWidth={STROKE} aria-hidden className="shrink-0 text-grey-600" />
                <span className="min-w-0 flex-1 truncate text-sm text-grey-950">{n}</span>
                <button type="button" onClick={() => onChange(names.filter((x) => x !== n))} aria-label={`Remove ${n}`} title="Remove" className={`flex size-[32px] cursor-pointer items-center justify-center rounded-[var(--radius-xs)] text-grey-600 hover:bg-grey-200/60 hover:text-grey-950 ${ring}`}>
                  <X size={16} strokeWidth={STROKE} aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-grey-500">No files yet.</p>
        )}
      </Dialog>
    </div>,
    document.body,
  )
}
