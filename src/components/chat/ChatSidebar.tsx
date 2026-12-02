import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ArrowRightLeft, Bell, ChevronRight, ChevronUp, Ellipsis, EllipsisVertical, FileText, FolderOpenDot, Clock4, Pin, PinOff, Trash2, Users, LayoutDashboard, Plus, Search, Settings, SlidersHorizontal, X, type LucideIcon } from 'lucide-react'
import { TintIcon } from '../ui/Icon'
import iconCollapse from '../../assets/icons/sidebar-collapse.svg'
import iconAgents from '../../assets/icons/menu-agents.svg'
import iconLibrary from '../../assets/icons/menu-library.svg'
import iconKnowledge from '../../assets/icons/menu-knowledge-base.svg'
import { BuddyFace } from '../buddy'
import { AgentFlyout } from './AgentFlyout'
import { EditSidebar } from './EditSidebar'
import { DoneMark } from './DoneMark'
import { WorkingLine } from './WorkingLine'
import { ProjectList, RecentChats } from './SidebarProjects'
import { WorkStack, type Work } from './WorkStack'
import { MenuButton, ring } from './Menu'
import { Dialog, buttonDanger, buttonQuiet } from '../settings/Dialog'
import { DEFAULT_STEPS, byRecent, projectLead, type ChatAgent, type Project, type Thread } from '../../lib/agentChat'
import { ProfileMenu, type SettingsSection } from '../settings/ProfileMenu'
import type { SidebarView } from '../../lib/sidebarPins'
import { PLANS, member } from '../../lib/plans'
import userAvatar from '../../assets/img/avatar-james.png'
import logo from '../../assets/img/logo-klax.svg'

const STROKE = 1.6

/** Which project page is open: a project, seen from one of its agents. */
export type ProjectPageRef = { agentId: string; projectId: string; /** Opened for the project itself, so it starts on every agent's chats. */ all?: boolean }

const topRow = 'flex h-[36px] w-full cursor-pointer items-center gap-[10px] rounded-[var(--radius-xs)] pr-[8px] pl-[4px] text-left text-sm text-grey-900 transition-colors hover:bg-grey-50 hover:text-grey-950'

function TopRow({ icon: Icon, glyph, children }: { icon?: LucideIcon; /** A drawn icon, in place of `icon`. */ glyph?: React.ReactNode; children: string }) {
  return (
    <>
      <span className="flex size-[28px] shrink-0 items-center justify-center text-grey-950">
        {Icon ? <Icon size={18} strokeWidth={STROKE} aria-hidden /> : glyph}
      </span>
      {children}
    </>
  )
}

/** A place kept between Search and More. Its three dots show on hover, keyboard focus and touch screens. */
function PinnedRow({ label, glyph, active, onSelect, onRemove }: { label: string; glyph: React.ReactNode; active: boolean; onSelect: () => void; onRemove: () => void }) {
  return (
    <div className={`group/pin relative rounded-[var(--radius-xs)] transition-colors ${active ? 'bg-surface-selected' : 'focus-within:bg-grey-50 hover:bg-grey-50'}`}>
      <button type="button" onClick={onSelect} aria-current={active ? 'page' : undefined} title={label} className={`${topRow} pr-[36px]! ${ring}`}>
        <TopRow glyph={glyph}>{label}</TopRow>
      </button>
      <div className="absolute top-[4px] right-[4px] opacity-0 group-focus-within/pin:opacity-100 group-hover/pin:opacity-100 [@media(hover:none)]:opacity-100">
        <MenuButton
          label={`Options for ${label}`}
          title="Options"
          buttonClass="flex size-[28px] cursor-pointer items-center justify-center rounded-[var(--radius-xs)] text-grey-600 transition-colors hover:bg-grey-100 hover:text-grey-950 aria-expanded:bg-grey-100 aria-expanded:text-grey-950"
          menuClass="top-[calc(100%+4px)] right-0"
          items={[{ label: 'Remove from sidebar', onSelect: onRemove }]}
        >
          <Ellipsis size={16} strokeWidth={STROKE} aria-hidden />
        </MenuButton>
      </div>
    </div>
  )
}

/** The workspace's places, behind the More row. Up to two can be kept above it. */
const placeItems = (onHome: () => void, onProjects: () => void) => [
  { id: 'agents', label: 'Agents', icon: <TintIcon src={iconAgents} size={22} />, onSelect: () => {} },
  { id: 'projects', label: 'Projects', icon: <FolderOpenDot size={18} strokeWidth={STROKE} aria-hidden />, onSelect: onProjects },
  { id: 'library', label: 'Library', icon: <TintIcon src={iconLibrary} size={22} />, onSelect: () => {} },
  { id: 'knowledge', label: 'Knowledge base', icon: <TintIcon src={iconKnowledge} size={22} />, onSelect: () => {} },
  { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={18} strokeWidth={STROKE} aria-hidden />, onSelect: onHome },
]

type Props = {
  buddy: ChatAgent
  agents: ChatAgent[]
  activeId: string
  /** Threads whose agent is working right now. */
  working: string[]
  /** Threads whose agent has finished since you last looked at them. */
  done: string[]
  onSelect: (thread: Thread, agent: ChatAgent) => void
  onRename: (threadId: string, title: string) => void
  onDelete: (threadId: string) => void
  /** A new chat with the agent, filed under one of its projects when given. */
  onNewChat: (agent: ChatAgent, projectId?: string) => void
  /** The logo, and Dashboard under More. */
  onHome: () => void
  /** The page with every project, from More or the Projects title. */
  onProjects: () => void
  /** That page is open. */
  browsing: boolean
  /** The stack of chats at work is folded into one line. */
  workHidden: boolean
  /** This sidebar is on screen, so Buddy can be on its cards. */
  here: boolean
  /** False for a moment when the page opens, before Buddy has news. */
  workReady: boolean
  onWorkHidden: (hidden: boolean) => void
  /** Places kept between Search and More, by id. */
  pins: string[]
  onPins: (pins: string[]) => void
  /** Starts making an agent with Buddy, the super agent. */
  onCreateAgent: () => void
  /** Agents kept at the top of the list, newest pin first. */
  pinnedAgents: string[]
  onPinAgent: (agentId: string, pinned: boolean) => void
  /** Deletes an agent and its chats, once the user has confirmed it. */
  onDeleteAgent: (agentId: string) => void
  /** Makes a workspace project and returns its id. */
  onCreateProject: (name: string) => string
  /** Workspace projects; each agent lists the ones assigned to it. */
  projects: Project[]
  /** Files a chat under a project, or takes it out of one (undefined). */
  onMoveThread: (threadId: string, projectId?: string) => void
  onRenameProject: (projectId: string, name: string) => void
  /** Takes a project off one agent; its chats stay with the agent, loose. */
  onRemoveProject: (agent: ChatAgent, projectId: string) => void
  /** Searches every chat, from the sidebar's search, in the history drawer. */
  onSearchChats: (query: string) => void
  /** Opens the search box over the app (Figma 9506:94680). */
  onOpenSearch: () => void
  /** The project page that is open, if any. */
  page?: ProjectPageRef
  /** Opens a project's page, from under one agent or, with `all`, for every agent in it. */
  onOpenProject: (agent: ChatAgent, projectId: string, all?: boolean) => void
  /** What is listed under Buddy. */
  view: SidebarView
  onView: (view: SidebarView) => void
  /** Opens the Settings window on a section (from the gear or the account menu). */
  onSettings: (section: SettingsSection) => void
  /** The bell: how many things wait on the user, whether anything else is unread, and the toggle. */
  bell: { urgent: number; unread: boolean; open: boolean; onToggle: (trigger: HTMLButtonElement) => void }
  /** Present when the sidebar is a drawer, so it can close itself. */
  onClose?: () => void
  /** Present when the sidebar is pinned beside the chat, so it can fold away. */
  onCollapse?: () => void
}

/**
 * The chat list: Buddy's own threads first, then each agent and the chats held
 * with it. Same weights as the admin settings list — Medium for the names you
 * choose between, Regular for everything under them.
 */
export function ChatSidebar({ buddy, agents, activeId, working, done, onSelect, onRename, onDelete, onNewChat, onHome, onProjects, browsing, workHidden, here, workReady, onWorkHidden, pins, onPins, onCreateAgent, pinnedAgents, onPinAgent, onDeleteAgent, onCreateProject, projects, onMoveThread, onRenameProject, onRemoveProject, onSearchChats, onOpenSearch, page, onOpenProject, view, onView, onSettings, bell, onClose, onCollapse }: Props) {
  const [query, setQuery] = useState('')
  const [searching, setSearching] = useState(false)
  const searchRow = useRef<HTMLButtonElement>(null)
  const places = placeItems(onHome, onProjects)
  const [editing, setEditing] = useState(false)
  const closeSearch = (refocus = false) => {
    setQuery('')
    setSearching(false)
    if (refocus) requestAnimationFrame(() => searchRow.current?.focus())
  }
  const owner = page ? [buddy, ...agents].find((a) => a.id === page.agentId) : [buddy, ...agents].find((a) => a.threads.some((t) => t.id === activeId))
  const [open, setOpen] = useState<Record<string, boolean>>(() => ({ buddy: true, [owner?.id ?? 'scout']: true }))
  const needle = query.trim().toLowerCase()

  /** Search here finds Buddy, agents and projects; chats themselves are searched in the history drawer. */
  const projectName = useMemo(() => Object.fromEntries(projects.map((p) => [p.id, p.name.toLowerCase()])), [projects])
  const filter = useMemo(
    () => (agent: ChatAgent) => {
      if (!needle || agent.name.toLowerCase().includes(needle)) return agent.threads
      return agent.threads.filter((t) => t.title.toLowerCase().includes(needle) || (!!t.project && projectName[t.project]?.includes(needle)))
    },
    [needle, projectName],
  )
  const projectMatch = (agent: ChatAgent) => !!needle && (agent.projects ?? []).some((id) => projectName[id]?.includes(needle))

  const pinRank = (a: ChatAgent) => (pinnedAgents.includes(a.id) ? pinnedAgents.indexOf(a.id) : pinnedAgents.length)
  const visible = agents.filter((a) => !needle || a.name.toLowerCase().includes(needle) || projectMatch(a)).sort((a, b) => pinRank(a) - pinRank(b))
  const showBuddy = !needle || buddy.name.toLowerCase().includes(needle) || projectMatch(buddy)
  const isOpen = (id: string) => !!needle || !!open[id]
  const setAll = (value: boolean) => setOpen(Object.fromEntries([buddy, ...agents].map((a) => [a.id, value])))
  /** One row of the list; Buddy's is the same as any agent's. */
  const group = (agent: ChatAgent) => (
    <AgentGroup
      agent={agent}
      threads={filter(agent)}
      open={isOpen(agent.id)}
      expanded={flyout?.agentId === agent.id}
      onHistory={(row) => setFlyout(flyout?.agentId === agent.id ? null : { agentId: agent.id, row })}
      /* Buddy is the super agent: it can't be pinned under Agents or deleted. */
      options={
        agent.id === buddy.id
          ? undefined
          : {
              pinned: pinnedAgents.includes(agent.id),
              onPin: () => onPinAgent(agent.id, !pinnedAgents.includes(agent.id)),
              onDelete: () => {
                setFlyout(null)
                setDeleting(agent)
              },
            }
      }
      onMain={() => {
        setFlyout(null)
        /* What it has just finished, or else your latest chat (not a run it started by itself), opens. */
        const recent = [...agent.threads].sort(byRecent)
        const latest = recent.find((t) => done.includes(t.id)) ?? recent.find((t) => !t.routine) ?? recent[0]
        if (latest) onSelect(latest, agent)
        else onNewChat(agent)
      }}
      onNewChat={(projectId) => onNewChat(agent, projectId)}
      projects={projects}
      needle={needle}
      onRenameProject={onRenameProject}
      onRemoveProject={(id) => onRemoveProject(agent, id)}
      page={page}
      onOpenProject={(id) => onOpenProject(agent, id)}
      agents={[buddy, ...agents]}
      activeId={activeId}
      working={working}
      done={done}
      onSelect={onSelect}
      onRename={onRename}
      onDelete={onDelete}
    />
  )
  /** The agent waiting on "Delete agent?" to be confirmed. */
  const [deleting, setDeleting] = useState<ChatAgent | null>(null)
  /** The agent whose chats are open beside the sidebar, and its row. */
  const [flyout, setFlyout] = useState<{ agentId: string; row: HTMLElement } | null>(null)
  /** The projects view's More row, while the other projects are open beside the sidebar. */
  const [moreProjects, setMoreProjects] = useState<HTMLElement | null>(null)
  const closeFlyout = useCallback(() => {
    setFlyout(null)
    setMoreProjects(null)
  }, [])
  const byProject = view === 'projects'
  const everyone = [buddy, ...agents]
  const currentProject = page?.projectId ?? everyone.flatMap((a) => a.threads).find((t) => t.id === activeId)?.project
  const openProject = (id: string) => onOpenProject(projectLead(everyone, id), id, true)
  const flyoutAgent = flyout && [buddy, ...agents].find((a) => a.id === flyout.agentId)
  /** Every chat that is working, or done and not yet opened. */
  const work: Work[] = (workReady ? [buddy, ...agents] : []).flatMap((agent) =>
    agent.threads.filter((t) => working.includes(t.id) || done.includes(t.id)).map((thread) => ({ agent, thread, done: !working.includes(thread.id) })),
  )
  /** While the account menu is up, the rest of the sidebar dims so the menu reads as its own layer. */
  const [accountOpen, setAccountOpen] = useState(false)

  return (
    <nav aria-label="Chats" className="relative flex h-full w-full min-w-0 flex-col bg-surface">
      <div className="flex h-[72px] shrink-0 items-center justify-between gap-[8px] px-[18px]">
        {/* The logo is the way back to the dashboard. */}
        <a href="#agent-chat" onClick={onHome} aria-label="Klax, go to home" title="Home" className={`-m-[4px] rounded-[var(--radius-xs)] p-[4px] ${ring}`}>
          <img src={logo} alt="" width={70} height={32} className="h-[32px] w-[70px]" />
        </a>
        <div className="flex items-center gap-[4px]">
          <button
            type="button"
            data-bell
            onClick={(e) => bell.onToggle(e.currentTarget)}
            aria-label={`Notifications${bell.urgent ? `, ${bell.urgent} need you` : bell.unread ? ', unread' : ''}`}
            aria-haspopup="dialog"
            aria-expanded={bell.open}
            title="Notifications"
            className={`relative flex size-[36px] cursor-pointer items-center justify-center rounded-[var(--radius-pill)] transition-colors hover:bg-grey-50 hover:text-grey-950 ${bell.open ? 'bg-grey-100 text-grey-950' : 'text-grey-950'} ${ring}`}
          >
            <Bell size={20} strokeWidth={STROKE} aria-hidden />
            {/* A count only for what waits on the user; anything else unread is a dot. */}
            {bell.urgent > 0 ? (
              <span aria-hidden className="figures absolute -top-[1px] -right-[2px] min-w-[18px] rounded-[var(--radius-pill)] border-2 border-solid border-surface bg-grey-950 px-[4px] text-center text-[10px]/[14px] font-medium text-white">
                {bell.urgent}
              </span>
            ) : bell.unread ? (
              <span aria-hidden className="absolute top-[6px] right-[7px] size-[8px] rounded-[var(--radius-pill)] border-2 border-solid border-surface bg-link" />
            ) : null}
          </button>
          {/* Always beside the bell: folds the pinned sidebar away, or closes the drawer on small screens. */}
          <button
            type="button"
            onClick={onClose ?? onCollapse}
            aria-label={onClose ? 'Close chat list' : 'Collapse sidebar'}
            title={onClose ? 'Close' : 'Collapse sidebar'}
            className={`flex size-[36px] cursor-pointer items-center justify-center rounded-[var(--radius-pill)] text-grey-950 transition-colors hover:bg-grey-50 hover:text-grey-950 ${ring}`}
          >
            <TintIcon src={iconCollapse} size={20} />
          </button>
        </div>
      </div>

      {/* The three things you reach for: one plain row each, icon then label, in line with the list below. */}
      <div className="flex shrink-0 flex-col gap-[2px] px-[12px] pt-[4px]">
        <button type="button" onClick={onCreateAgent} title="Create agent" className={`${topRow} ${ring}`}>
          <TopRow icon={Plus}>Create agent</TopRow>
        </button>

        {/* Search turns into its own field where it stands; leaving it empty puts the row back. */}
        {searching ? (
          <label className={`${topRow} cursor-text bg-grey-50`}>
            <span className="flex size-[28px] shrink-0 items-center justify-center">
              <Search size={18} strokeWidth={STROKE} aria-hidden />
            </span>
            <input
              autoFocus
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onBlur={() => !query.trim() && closeSearch()}
              onKeyDown={(e) => {
                if (e.key !== 'Escape') return
                /* The drawer this may sit in must not close as well. */
                e.preventDefault()
                closeSearch(true)
              }}
              placeholder="Search"
              aria-label="Search agents and projects"
              className="h-full w-full min-w-0 bg-transparent text-base text-grey-950 outline-none placeholder:text-grey-500 sm:text-sm [&::-webkit-search-cancel-button]:hidden"
            />
            {query && (
              <button type="button" onClick={() => closeSearch(true)} aria-label="Clear search" className={`flex size-[24px] shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-pill)] text-grey-500 hover:bg-grey-100 hover:text-grey-950 ${ring}`}>
                <X size={14} strokeWidth={STROKE} aria-hidden />
              </button>
            )}
          </label>
        ) : (
          <button ref={searchRow} type="button" onClick={onOpenSearch} title="Search chats and projects" className={`${topRow} ${ring}`}>
            <TopRow icon={Search}>Search</TopRow>
          </button>
        )}

        {/* Places kept here, at most two; hovering one shows how to take it off. */}
        {places
          .filter((p) => pins.includes(p.id))
          .map((p) => (
            <PinnedRow
              key={p.id}
              label={p.label}
              glyph={p.icon}
              active={browsing && p.id === 'projects'}
              onSelect={p.onSelect}
              onRemove={() => {
                onPins(pins.filter((id) => id !== p.id))
                requestAnimationFrame(() => searchRow.current?.focus())
              }}
            />
          ))}

        {/* Opens just outside the sidebar, level with its row. The row stays lit and the
            menu points back at it, so the two read as one. Below 560px there is no room
            beside the sidebar, so there it drops under the row. */}
        <MenuButton
          label="More"
          buttonClass={`${topRow} aria-expanded:bg-grey-100 aria-expanded:text-grey-950`}
          menuClass="z-40! max-[559px]:top-[calc(100%+2px)] max-[559px]:left-[4px] min-[560px]:top-[-7px] min-[560px]:left-[calc(100%+20px)] before:absolute before:top-[19px] before:left-[-6px] before:size-[10px] before:rotate-45 before:rounded-bl-[2px] before:border-b before:border-l before:border-solid before:border-rule before:bg-surface max-[559px]:before:hidden"
          items={[...places, { label: 'Edit sidebar', icon: <span />, divided: true, onSelect: () => setEditing(true) }]}>
          <TopRow icon={Ellipsis}>More</TopRow>
        </MenuButton>
      </div>

      {/* Parts the actions from the list; it stays put while the list scrolls. */}
      <div aria-hidden className="mx-[12px] mt-[10px] h-px shrink-0 bg-rule" />

      <div onScroll={closeFlyout} className={`min-h-0 flex-1 overflow-y-auto px-[12px] pt-[10px] [scrollbar-width:thin] pb-[16px] ${work.length && workHidden ? 'max-[559px]:pb-[68px]' : ''}`}>
        {showBuddy && (
          <>
            {group(buddy)}
            {SHOW_BUDDY_CHATS && <Threads agent={buddy} done={done} threads={filter(buddy)} open activeId={activeId} working={working} onSelect={onSelect} onRename={onRename} onDelete={onDelete} />}
          </>
        )}

        <div className="mt-[14px] flex items-center justify-between py-[2px] pr-[2px] pl-[10px]">
          <h2>
            <button type="button" onClick={byProject ? onProjects : undefined} title={byProject ? 'All projects' : 'All agents'} className={`-mx-[6px] flex cursor-pointer items-center gap-[2px] rounded-[var(--radius-xs)] px-[6px] py-[2px] text-sm text-grey-500 transition-colors hover:bg-grey-50 hover:text-grey-950 ${ring}`}>
              {byProject ? 'Projects' : 'Agents'}
              <ChevronRight size={14} strokeWidth={STROKE} aria-hidden />
            </button>
          </h2>
          {/* Always shown, so the list can be changed back and forth. */}
          <MenuButton
            label="Change view"
            buttonClass="flex size-[28px] cursor-pointer items-center justify-center rounded-[var(--radius-xs)] text-grey-600 transition-colors hover:bg-grey-50 hover:text-grey-950 aria-expanded:bg-grey-100 aria-expanded:text-grey-950"
            menuClass="top-[calc(100%+4px)] right-0"
            items={[
              { label: 'Agents', selected: !byProject, onSelect: () => onView('agents') },
              { label: 'Projects', selected: byProject, onSelect: () => onView('projects') },
              ...(SHOW_PROJECTS && !byProject
                ? [
                    { label: 'Expand all', onSelect: () => setAll(true) },
                    { label: 'Collapse all', onSelect: () => setAll(false) },
                  ]
                : []),
            ]}
          >
            <Ellipsis size={16} strokeWidth={STROKE} aria-hidden />
          </MenuButton>
        </div>

        {byProject ? (
          <>
            <ProjectList projects={projects} agents={everyone} working={working} done={done} currentId={currentProject} needle={needle} more={moreProjects} onMore={setMoreProjects} onOpen={openProject} />
            <RecentChats agents={everyone} working={working} done={done} activeId={page ? '' : activeId} needle={needle} onSelect={onSelect} />
          </>
        ) : (
          <ul className="mt-[4px] flex flex-col gap-[4px]">
            {visible.map((agent) => (
              <li key={agent.id}>
                {group(agent)}
              </li>
            ))}
          </ul>
        )}

        {needle && !showBuddy && (byProject ? !projects.some((p) => p.name.toLowerCase().includes(needle)) && !everyone.some((a) => a.threads.some((t) => t.title.toLowerCase().includes(needle))) : visible.length === 0) && (
          <p role="status" className="px-[10px] pt-[16px] pb-[4px] text-sm/[var(--leading-relaxed)] text-grey-500">
            {byProject ? 'No projects or chats' : 'No agents or projects'} match “{query.trim()}”.
          </p>
        )}
        {/* Chats are not listed here, so the search hands over to the history drawer for them. */}
        {needle && (
          <button type="button" onClick={() => onSearchChats(query.trim())} className={`mt-[8px] flex h-[36px] w-full cursor-pointer items-center gap-[8px] rounded-[var(--radius-xs)] px-[10px] text-left text-sm text-grey-900 transition-colors hover:bg-grey-50 hover:text-grey-950 ${ring}`}>
            <Search size={16} strokeWidth={STROKE} aria-hidden className="shrink-0 text-grey-600" />
            <span className="min-w-0 truncate">
              Search chats for “{query.trim()}”
            </span>
          </button>
        )}
      </div>

      {deleting && (
        <DeleteAgentDialog
          agent={deleting}
          onConfirm={() => {
            onDeleteAgent(deleting.id)
            setDeleting(null)
          }}
          onClose={() => setDeleting(null)}
        />
      )}

      {editing && <EditSidebar places={places} pins={pins} onChange={onPins} onClose={() => setEditing(false)} />}

      {flyout && flyoutAgent && (
        <AgentFlyout
          agent={flyoutAgent}
          anchor={flyout.row}
          projects={projects}
          activeId={page ? '' : activeId}
          working={working}
          done={done}
          onSelect={(t) => {
            onSelect(t, flyoutAgent)
            closeFlyout()
          }}
          onNewChat={() => {
            onNewChat(flyoutAgent)
            closeFlyout()
          }}
          onRename={onRename}
          onDelete={onDelete}
          onMove={onMoveThread}
          onCreateProject={onCreateProject}
          onClose={closeFlyout}
        />
      )}

      <WorkStack items={work} hidden={workHidden} here={here} fly={!onClose} onHidden={onWorkHidden} onOpen={onSelect} />

      {accountOpen && <div aria-hidden className="absolute inset-0 z-20 bg-grey-950/25 transition-opacity" />}
      <div className={`relative shrink-0 border-t border-solid border-rule bg-surface px-[12px] py-[12px] ${accountOpen ? 'z-30' : ''}`}>
        <Account onSettings={onSettings} onOpenChange={setAccountOpen} />
      </div>
    </nav>
  )
}

/**
 * Prototype role. Admins get "Manage organisation" in the account menu, which
 * opens the organisation's settings; everyone gets their own Settings.
 * Set to false to see the member's menu.
 */
const IS_ADMIN = true

/** Agent tools live in the account menu; the workspace places are behind More, at the top. */
const PLACES = [
  {
    title: 'Agent tools',
    items: [
      { label: 'Skill', icon: FileText },
      { label: 'Routines', icon: ArrowRightLeft },
      { label: 'Plugin', icon: SlidersHorizontal },
    ],
  },
]

/**
 * Who is signed in, at the foot of the sidebar. Avatar, name and chevron are
 * one button that opens the account menu (agent tools, Settings, Usage,
 * Billing, Language, Help, Log out). The gear goes straight to Settings.
 */
function Account({ onSettings, onOpenChange }: { onSettings: (section: SettingsSection) => void; onOpenChange: (open: boolean) => void }) {
  const [open, setOpen] = useState(false)
  useEffect(() => onOpenChange(open), [open, onOpenChange])
  const toggle = useRef<HTMLButtonElement>(null)
  const close = () => {
    setOpen(false)
    toggle.current?.focus()
  }
  const icon = `flex size-[32px] shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-xs)] text-grey-600 transition-colors hover:bg-grey-50 hover:text-grey-950 ${ring}`

  return (
    <div className="relative flex items-center gap-[4px]">
      {/* Avatar, name and chevron are one control: the whole group opens the account menu. */}
      <button
        ref={toggle}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={`Account menu, ${member.name}`}
        aria-haspopup="menu"
        aria-expanded={open}
        className={`flex min-w-0 cursor-pointer items-center gap-[8px] rounded-[var(--radius-xs)] py-[4px] pr-[6px] pl-[4px] transition-colors hover:bg-grey-50 ${open ? 'bg-grey-100' : ''} ${ring}`}
      >
        <img src={userAvatar} alt="" width={32} height={32} className="size-[32px] shrink-0 rounded-[var(--radius-pill)] object-cover" />
        <span className="min-w-0 truncate text-sm font-medium text-grey-950">{member.name}</span>
        <ChevronUp size={16} strokeWidth={STROKE} aria-hidden className={`shrink-0 text-grey-600 transition-transform duration-200 motion-reduce:transition-none ${open ? '' : 'rotate-180'}`} />
      </button>
      <span className="flex-1" />
      <button type="button" onClick={() => onSettings('general')} aria-label="Settings" title="Settings" className={icon}>
        <Settings size={18} strokeWidth={STROKE} aria-hidden />
      </button>
      {open && (
        <ProfileMenu
          className="bottom-[calc(100%+8px)] inset-x-0 w-auto! border-rule-strong!"
          name={member.name}
          email={member.email}
          org={member.org}
          planName={PLANS[member.plan].name}
          admin={IS_ADMIN ? { requests: 0 } : undefined}
          places={PLACES.map((g) => ({ ...g, items: g.items.map((p) => ({ ...p, onSelect: () => setOpen(false) })) }))}
          onClose={close}
          onOpen={(section) => {
            setOpen(false)
            onSettings(section)
          }}
        />
      )}
    </div>
  )
}

/**
 * Projects under each agent. Hidden for now: the list is agents only, with
 * nothing to expand, so the chevrons and expand/collapse go with them. Search
 * results still list projects that match. Set to true to bring them back.
 */
const SHOW_PROJECTS = false

/** Buddy's chats listed under it. Hidden: Buddy is one row like any agent, and its chats are in the history. */
const SHOW_BUDDY_CHATS = false

/**
 * Buddy or an agent in the list: a large avatar, the name, and under it one
 * line that is either the last thing said or, while it works, what it is doing.
 * The line keeps its place and height, so starting and finishing never moves
 * the list. Clicking opens your latest chat with it. Hovering shows a history
 * icon, the one in a chat's header, that opens its chats beside the sidebar,
 * and for agents (not Buddy) three dots to pin it to the top or delete it.
 */
type AgentOptions = { pinned: boolean; onPin: () => void; onDelete: () => void }

function AgentRow({ agent, working, done, active, expanded, onMain, onHistory, options }: { agent: ChatAgent; working: string[]; done: string[]; active: boolean; /** Its chats are open beside the sidebar. */ expanded: boolean; onMain: () => void; /** Opens its chats beside the sidebar, level with this row. */ onHistory: (row: HTMLElement) => void; /** Pin and delete, behind the three dots. */ options?: AgentOptions }) {
  const busy = agent.threads.some((t) => working.includes(t.id))
  /** Something it finished that you haven't opened yet. */
  const ready = agent.threads.some((t) => done.includes(t.id))
  const recent = [...agent.threads].sort(byRecent)
  const last = recent.find((t) => done.includes(t.id)) ?? recent[0]
  const ref = useRef<HTMLDivElement>(null)
  return (
    <div ref={ref} className={`group/agent relative rounded-[var(--radius-field)] transition-colors ${active || expanded ? 'bg-surface-selected' : 'focus-within:bg-grey-50 hover:bg-grey-50'}`}>
      <button
        type="button"
        onClick={onMain}
        aria-current={active ? 'page' : undefined}
        title={agent.name}
        className={`flex h-[58px] w-full min-w-0 cursor-pointer items-center gap-[12px] rounded-[var(--radius-field)] pl-[12px] text-left ${options ? 'group-focus-within/agent:pr-[80px] group-hover/agent:pr-[80px] [@media(hover:none)]:pr-[80px]' : 'group-focus-within/agent:pr-[46px] group-hover/agent:pr-[46px] [@media(hover:none)]:pr-[46px]'} ${expanded ? (options ? 'pr-[80px]' : 'pr-[46px]') : 'pr-[12px]'} ${ring}`}
      >
        <span className="relative flex size-[34px] shrink-0 items-center justify-center">
          {agent.avatar ? <img src={agent.avatar} alt="" width={34} height={34} className="size-[34px] rounded-[var(--radius-pill)] object-cover" /> : <BuddyFace size="sm" />}
          {ready && <DoneMark className={`absolute -right-[3px] -bottom-[2px] border-2 ${active || expanded ? 'border-surface-selected' : 'border-surface group-hover/agent:border-grey-50'}`} />}
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-[1px]">
          <span className="flex min-w-0 items-center gap-[2px] text-sm/[var(--leading-snug)] font-medium text-grey-950">
            <span className="truncate">{agent.name.split(' - ')[0]}</span>
            {options?.pinned && (
              <>
                <Pin size={12} strokeWidth={STROKE} aria-hidden className="ml-[2px] shrink-0 rotate-45 text-grey-500" />
                <span className="sr-only">, pinned</span>
              </>
            )}
            {busy ? <span className="sr-only">, working</span> : ready && <span className="sr-only">, done</span>}
          </span>
          <span aria-hidden={busy || undefined} className="block min-w-0 text-xs/[var(--leading-snug)] text-grey-600">
            {busy ? <WorkingLine steps={agent.steps ?? DEFAULT_STEPS} /> : <span className={`block truncate ${ready ? 'font-medium text-grey-950' : ''}`}>{last?.preview ?? 'No chats yet'}</span>}
          </span>
        </span>
      </button>
      <button
        type="button"
        onClick={() => ref.current && onHistory(ref.current)}
        aria-label={`Chat history with ${agent.name.split(' - ')[0]}`}
        aria-haspopup="dialog"
        aria-expanded={expanded}
        title="Chat history"
        className={`absolute top-1/2 ${options ? 'right-[42px]' : 'right-[8px]'} -mt-[16px] flex size-[32px] cursor-pointer items-center justify-center rounded-[var(--radius-xs)] text-grey-600 transition-[opacity,background-color,color] duration-150 hover:bg-grey-200/60 hover:text-grey-950 group-focus-within/agent:opacity-100 group-hover/agent:opacity-100 [@media(hover:none)]:opacity-100 ${expanded ? 'bg-grey-200/60 text-grey-950 opacity-100' : 'opacity-0'} ${ring}`}
      >
        <Clock4 size={18} strokeWidth={STROKE} aria-hidden />
      </button>
      {options && (
        /* Stays up while its menu is open, even once the pointer has left the row. */
        <div className="absolute top-1/2 right-[8px] -mt-[16px] opacity-0 transition-opacity duration-150 group-focus-within/agent:opacity-100 group-hover/agent:opacity-100 has-[[aria-expanded=true]]:opacity-100 [@media(hover:none)]:opacity-100">
          <MenuButton
            label={`Options for ${agent.name.split(' - ')[0]}`}
            title="More options"
            buttonClass="flex size-[32px] cursor-pointer items-center justify-center rounded-[var(--radius-xs)] text-grey-600 transition-colors hover:bg-grey-200/60 hover:text-grey-950 aria-expanded:bg-grey-200/60 aria-expanded:text-grey-950"
            menuClass="top-[calc(100%+4px)] right-0"
            items={[
              options.pinned
                ? { label: 'Unpin', icon: <PinOff size={16} strokeWidth={STROKE} aria-hidden />, onSelect: options.onPin }
                : { label: 'Pin to top', icon: <Pin size={16} strokeWidth={STROKE} aria-hidden />, onSelect: options.onPin },
              { label: 'Delete agent', icon: <Trash2 size={16} strokeWidth={STROKE} aria-hidden className="text-alert" />, onSelect: options.onDelete, danger: true, divided: true },
            ]}
          >
            <EllipsisVertical size={18} strokeWidth={STROKE} aria-hidden />
          </MenuButton>
        </div>
      )}
    </div>
  )
}

type GroupProps = {
  agent: ChatAgent
  done: string[]
  threads: Thread[]
  open: boolean
  activeId: string
  working: string[]
  onSelect: Props['onSelect']
  onRename: Props['onRename']
  onDelete: Props['onDelete']
}

function Threads({ agent, threads, open, activeId, working, onSelect, onRename, onDelete }: GroupProps) {
  return (
    <ul id={`threads-${agent.id}`} hidden={!open} className="flex flex-col pt-[2px] pb-[6px]">
      {threads.map((thread) => (
        <ThreadRow key={thread.id} thread={thread} nested active={thread.id === activeId} working={working.includes(thread.id)} onSelect={() => onSelect(thread, agent)} onRename={(title) => onRename(thread.id, title)} onDelete={() => onDelete(thread.id)} />
      ))}
      {threads.length === 0 && <li className="py-[8px] pl-[58px] text-sm text-grey-500">No chats yet</li>}
    </ul>
  )
}

type TreeProps = {
  /** Every agent, to tell which projects are shared. */
  agents: ChatAgent[]
  projects: Project[]
  needle: string
  onNewChat: (projectId?: string) => void
  onRenameProject: Props['onRenameProject']
  onRemoveProject: (projectId: string) => void
  /** The project page that is open, if any. */
  page?: ProjectPageRef
  onOpenProject: (projectId: string) => void
}

/** One agent, or Buddy: its row and, when shown, its projects. */
function AgentGroup({ onMain, onHistory, expanded, options, ...props }: GroupProps & TreeProps & { onMain: () => void; onHistory: (row: HTMLElement) => void; expanded: boolean; options?: AgentOptions }) {
  const { agent, page, activeId, working } = props
  return (
    <div>
      <AgentRow agent={agent} working={working} done={props.done} active={page ? !page.all && page.agentId === agent.id : agent.threads.some((t) => t.id === activeId)} expanded={expanded} onMain={onMain} onHistory={onHistory} options={options} />
      {(SHOW_PROJECTS || props.needle) && <AgentTree {...props} />}
    </div>
  )
}

/**
 * An open agent lists its projects only, most recently active first. Chats
 * live one level down: a project opens its page (its chats, instructions and
 * files), and every chat is in the history drawer. An agent with no projects
 * says so and nothing more.
 */
function AgentTree({ agent, agents, threads, open, activeId, working, projects, needle, page, onOpenProject, onNewChat, onRenameProject, onRemoveProject }: GroupProps & TreeProps) {
  const recency = (id: string) => Math.min(...threads.filter((t) => t.project === id).map((t) => t.age ?? 0), Infinity)
  const assigned = (agent.projects ?? [])
    .map((id) => projects.find((p) => p.id === id))
    .filter((p): p is Project => !!p)
    .filter((p) => !needle || agent.name.toLowerCase().includes(needle) || p.name.toLowerCase().includes(needle))
    .sort((a, b) => recency(a.id) - recency(b.id))
  const short = agent.name.split(' - ')[0]

  return (
    <ul id={`threads-${agent.id}`} hidden={!open} className="flex flex-col pt-[2px] pb-[6px]">
      {assigned.map((p) => {
        const inside = threads.filter((t) => t.project === p.id)
        const shared = agents.filter((a) => a.id !== agent.id && a.projects?.includes(p.id)).map((a) => a.name.split(' - ')[0])
        return (
          <ProjectRow
            key={p.id}
            project={p}
            agentName={short}
            shared={shared}
            busy={inside.some((t) => working.includes(t.id))}
            /* The page that is open, or else the project of the chat that is open. */
            current={page ? page.agentId === agent.id && page.projectId === p.id : inside.some((t) => t.id === activeId)}
            onOpen={() => onOpenProject(p.id)}
            onNewChat={() => onNewChat(p.id)}
            onRename={(name) => onRenameProject(p.id, name)}
            onRemove={() => onRemoveProject(p.id)}
          />
        )
      })}
      {!needle && assigned.length === 0 && <li className="py-[6px] pl-[58px] text-xs text-grey-500">No projects yet</li>}
    </ul>
  )
}

/**
 * A project under an agent: one line that opens the project's page. The open
 * one is tinted. A shared project shows how many agents work in it until hover
 * swaps that for its actions; a project with a working chat reads in the
 * working colour.
 */
function ProjectRow({ project, agentName, shared, busy, current, onOpen, onNewChat, onRename, onRemove }: { project: Project; agentName: string; shared: string[]; busy: boolean; current: boolean; onOpen: () => void; onNewChat: () => void; onRename: (name: string) => void; onRemove: () => void }) {
  const [editing, setEditing] = useState(false)
  const iconBtn = 'flex size-[28px] cursor-pointer items-center justify-center rounded-[var(--radius-xs)] text-grey-600 transition-colors hover:bg-grey-100 hover:text-grey-950'
  const sharedLabel = shared.length ? `Also with ${shared.join(', ')}` : ''

  function commit(value: string) {
    const next = value.trim()
    if (next && next !== project.name) onRename(next)
    setEditing(false)
  }

  if (editing)
    return (
      <li className="pl-[50px]">
        <input
          autoFocus
          defaultValue={project.name}
          aria-label="Project name"
          onFocus={(e) => e.currentTarget.select()}
          onBlur={(e) => commit(e.currentTarget.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commit(e.currentTarget.value)
            if (e.key === 'Escape') setEditing(false)
          }}
          className="h-[36px] w-full rounded-[var(--radius-xs)] border border-solid border-grey-400 bg-surface px-[8px] text-sm text-grey-950 outline-none"
        />
      </li>
    )

  return (
    <li className={`group/project relative flex h-[36px] items-center rounded-[var(--radius-xs)] transition-colors ${current ? 'bg-grey-50' : 'focus-within:bg-grey-50 hover:bg-grey-50'}`}>
      <button
        type="button"
        onClick={onOpen}
        aria-current={current ? 'page' : undefined}
        title={sharedLabel ? `${project.name} · ${sharedLabel}` : project.name}
        className={`flex h-full min-w-0 flex-1 cursor-pointer items-center gap-[8px] rounded-[var(--radius-xs)] pr-[40px] pl-[58px] text-left group-focus-within/project:pr-[66px] group-hover/project:pr-[66px] ${ring}`}
      >
        <FolderOpenDot size={16} strokeWidth={STROKE} aria-hidden className={`shrink-0 ${current ? 'text-grey-950' : 'text-grey-600'}`} />
        <span className={`min-w-0 truncate text-sm ${busy ? 'text-working' : current ? 'font-medium text-grey-950' : 'text-grey-900'}`}>
          {project.name}
          <span className="sr-only">{busy ? ', working' : ''}{sharedLabel ? `. ${sharedLabel}` : ''}</span>
        </span>
      </button>
      {/* Shared with other agents: a quiet count, replaced by the actions on hover. */}
      {shared.length > 0 && (
        <span aria-hidden className="pointer-events-none absolute right-[10px] flex items-center gap-[3px] text-xs text-grey-500 group-focus-within/project:opacity-0 group-hover/project:opacity-0 [@media(hover:none)]:hidden">
          <Users size={12} strokeWidth={STROKE} />
          <span className="figures">{shared.length + 1}</span>
        </span>
      )}
      <div className="absolute right-[4px] flex items-center gap-[2px] opacity-0 group-focus-within/project:opacity-100 group-hover/project:opacity-100 [@media(hover:none)]:opacity-100">
        <MenuButton
          label={`Options for ${project.name}`}
          title="Options"
          buttonClass={iconBtn}
          menuClass="top-[calc(100%+4px)] right-0"
          items={[
            { label: 'Open project', onSelect: onOpen },
            { label: 'New chat in project', onSelect: onNewChat },
            { label: 'Rename project', onSelect: () => setEditing(true) },
            { label: `Remove from ${agentName}`, onSelect: onRemove, danger: true },
          ]}
        >
          <Ellipsis size={16} strokeWidth={STROKE} aria-hidden />
        </MenuButton>
        <button type="button" onClick={onNewChat} aria-label={`New chat in ${project.name}`} title="New chat in project" className={`${iconBtn} ${ring}`}>
          <Plus size={16} strokeWidth={STROKE} aria-hidden />
        </button>
      </div>
    </li>
  )
}

type MenuItem = { label: string; onSelect: () => void; icon?: React.ReactNode }

function ThreadRow({ thread, active, working, onSelect, onRename, onDelete, nested = false, moves = [] }: { thread: Thread; active: boolean; working: boolean; onSelect: () => void; onRename: (title: string) => void; onDelete: () => void; /** Inside a project: indented one step further. */ nested?: boolean; /** Move-to-project actions for the row's menu. */ moves?: MenuItem[] }) {
  const [editing, setEditing] = useState(false)
  const field = useRef<HTMLInputElement>(null)

  function commit(value: string) {
    const next = value.trim()
    if (next && next !== thread.title) onRename(next)
    setEditing(false)
  }

  if (editing)
    return (
      <li className={nested ? 'pl-[50px]' : 'pl-[26px]'}>
        <input
          ref={field}
          autoFocus
          defaultValue={thread.title}
          aria-label="Chat name"
          onFocus={(e) => e.currentTarget.select()}
          onBlur={(e) => commit(e.currentTarget.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commit(e.currentTarget.value)
            if (e.key === 'Escape') setEditing(false)
          }}
          className="h-[38px] w-full rounded-[var(--radius-xs)] border border-solid border-grey-400 bg-surface px-[8px] text-sm text-grey-950 outline-none"
        />
      </li>
    )

  return (
    <li className="group/row relative flex items-center rounded-[var(--radius-xs)] transition-colors hover:bg-grey-50">
      <button
        type="button"
        onClick={onSelect}
        aria-current={active ? 'page' : undefined}
        title={thread.title}
        className={`flex h-[36px] min-w-0 flex-1 cursor-pointer items-center rounded-[var(--radius-xs)] pr-[10px] text-left text-sm group-focus-within/row:pr-[34px] group-hover/row:pr-[34px] [@media(hover:none)]:pr-[34px] ${nested ? 'pl-[58px]' : 'pl-[34px]'} ${active ? 'font-medium text-grey-950' : 'text-grey-900'} ${ring}`}
      >
        <span className={`min-w-0 truncate ${working ? 'text-working' : ''}`}>{thread.title}</span>
        {working && <span className="sr-only">, working</span>}
      </button>
      {/* Shown on hover or keyboard focus, and always on touch screens. */}
      <div className="absolute right-[4px] opacity-0 group-focus-within/row:opacity-100 group-hover/row:opacity-100 [@media(hover:none)]:opacity-100">
        <MenuButton
          label={`Options for ${thread.title}`}
          title="Options"
          buttonClass="flex size-[30px] cursor-pointer items-center justify-center rounded-[var(--radius-xs)] text-grey-600 transition-colors hover:bg-grey-100 hover:text-grey-950"
          menuClass="top-[calc(100%+4px)] right-0"
          items={[
            { label: 'Rename', onSelect: () => setEditing(true) },
            ...moves,
            { label: 'Delete chat', onSelect: onDelete, danger: true },
          ]}
        >
          <Ellipsis size={16} strokeWidth={STROKE} aria-hidden />
        </MenuButton>
      </div>
    </li>
  )
}

/** "Delete Scout?": deleting an agent takes its chats with it, so it is asked first. */
function DeleteAgentDialog({ agent, onConfirm, onClose }: { agent: ChatAgent; onConfirm: () => void; onClose: () => void }) {
  const name = agent.name.split(' - ')[0]
  const chats = agent.threads.filter((t) => !t.incognito).length
  return createPortal(
    <div className="fixed inset-0 z-50">
      <Dialog
        title={`Delete ${name}?`}
        subtitle={`${name} and ${chats === 1 ? 'its 1 chat' : `its ${chats} chats`} will be deleted. Projects stay, along with other agents' chats in them. This can't be undone.`}
        width={440}
        onClose={onClose}
        footer={
          <>
            <button type="button" onClick={onClose} className={`${buttonQuiet} ${ring}`}>
              Cancel
            </button>
            <button type="button" onClick={onConfirm} className={`${buttonDanger} ${ring}`}>
              Delete agent
            </button>
          </>
        }
      />
    </div>,
    document.body,
  )
}
