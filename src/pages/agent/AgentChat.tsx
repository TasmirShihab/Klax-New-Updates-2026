import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, ChevronDown, CircleHelp, FolderOpenDot, Clock4, PanelLeft, Plus } from 'lucide-react'
import type { SettingsSection } from '../../components/settings/ProfileMenu'
import { SkipLink } from '../../components/layout/SkipLink'
import { ChatSidebar, type ProjectPageRef } from '../../components/chat/ChatSidebar'
import { loadPins, loadView, savePins, saveView, type SidebarView } from '../../lib/sidebarPins'
import { AVATAR_COLORS, AVATAR_SHAPES, avatarSrc } from '../../lib/agentAvatars'
import { playDone } from '../../lib/doneSound'
import { AgentHome } from '../../components/home/AgentHome'
import { TintIcon } from '../../components/ui/Icon'
import iconIncognito from '../../assets/icons/incognito.svg'
import { firstName } from '../../lib/profile'
import { member } from '../../lib/plans'
import type { AgentTemplate } from '../../lib/agentTemplates'
import { WorkingLine } from '../../components/chat/WorkingLine'
import { CONVERSATIONS, NOVEMBER_DONE, REPLIES, type Turn } from '../../lib/conversations'
import { AgentPanel } from '../../components/chat/AgentPanel'
import { ProjectPage } from '../../components/chat/ProjectPage'
import { ProjectsPage } from '../../components/chat/ProjectsPage'
import { AgentMessage, MessageActions, RichText, UserMessage, plain } from '../../components/chat/ChatMessage'
import { ConnectionCard, type Decision } from '../../components/chat/ConnectionCard'
import { ChatComposer } from '../../components/chat/ChatComposer'
import { MenuButton, ring } from '../../components/chat/Menu'
import { NotificationPanel, useNotifications } from '../../components/chat/NotificationPanel'
import { SearchModal } from '../../components/chat/SearchModal'
import { AssignProjects } from '../../components/chat/AssignProjects'
import { ChatHistoryPanel } from '../../components/chat/ChatHistory'
import { SetupFinish, SetupHero, SetupQuestion, SetupTab, SetupTranscript } from '../../components/chat/Onboarding'
import { SETUP_DONE, SETUP_PLACEHOLDER, SETUP_THREAD, answered as isAnswered, firstOpen, firstWord, nextOpen, question, setupCount, type SetupAnswers } from '../../lib/onboarding'
import { BuddyFace } from '../../components/buddy'
import { projectLead,
  APPROVAL_LEAD,
  BUDDY_THREADS,
  CHAT_AGENTS,
  CHAT_MODELS,
  DEFAULT_THREAD,
  INTEGRATION_REQUESTS,
  WORKSPACE_PROJECTS,
  REPLY_TIME,
  SCOUT_ASKS,
  SCOUT_CLOSE,
  SCOUT_INTRO,
  USER_REPLY,
  type ChatAgent,
  type Project,
  DEFAULT_STEPS,
  type Routine,
  type Thread,
} from '../../lib/agentChat'
import { workspace } from '../../lib/team'
import workspaceLogo from '../../assets/img/brands/workspace-selise.svg'

const COMPOSER_ID = 'chat-composer'

/** Where each account-menu entry lands in Settings: personal pages for the user, #admin for the organisation. */
const SETTINGS_ROUTE: Record<SettingsSection, string> = {
  general: '#personal/account',
  usage: '#personal/usage',
  billing: '#admin/billing',
  overview: '#admin/usage',
  requests: '#admin/teams',
  people: '#admin/teams',
  packages: '#admin/billing',
  'org-billing': '#admin/billing',
}
const CONNECT_MS = 900
/** The agent panel's closing slide; it stays mounted until it is over. */
const PANEL_MS = 300
/** How long an agent stays working after you send it a message (a stand-in for its reply). */
const WORK_MS = 6000
/** How long the done mark stays when you are watching the chat it is in. */
const DONE_MS = 4000
/** Buddy greets you on the home page before it goes to tell what is going on. */
const GREET_MS = 1200
/** From here up the sidebar is pinned rather than a drawer (Tailwind's lg). */
const WIDE = '(min-width: 1024px)'
/** When Invoice chaser, who starts mid-task, is done. */
const FIRST_DONE_MS = 15000
/** Siera's two chats, which show the working state and never finish. */
const ENDLESS = ['partners', 'partner-email']
/** What Create agent puts in the home page's box. */
const CREATE_PROMPT = 'Create a new agent for me'
const shorten = (text: string) => (text.length > 48 ? `${text.slice(0, 46).trimEnd()}…` : text)


const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * A chat with one agent (Figma 9012:205588): Scout introduces itself, the user
 * agrees, and Scout asks for the three apps it needs, one card each.
 *
 * Built for 1440 and responsive both ways. At `lg` and up the chat list is a
 * column; below it the list becomes a drawer behind a button in the header, and
 * below `md` the app rail goes too, as it does in Settings.
 */
export function AgentChat({ startOnboarding = false }: { /** Straight after login: open on onboarding in Buddy's chat rather than on home. */ startOnboarding?: boolean }) {
  const [buddy, setBuddy] = useState(BUDDY_THREADS)
  const [agents, setAgents] = useState(CHAT_AGENTS)
  const [activeId, setActiveId] = useState(startOnboarding ? SETUP_THREAD : DEFAULT_THREAD)
  const [drawer, setDrawer] = useState(false)
  /** What has been said in each chat since the page opened, after its sample conversation. */
  const [sent, setSent] = useState<Record<string, Turn[]>>({})
  /** Chats whose agent is working right now. Siera and Invoice chaser start mid-task: Siera never ends, Invoice chaser does. */
  const [working, setWorking] = useState<string[]>([...ENDLESS, 'november'])
  const [decisions, setDecisions] = useState<Record<string, Decision>>({})
  const scroller = useRef<HTMLDivElement>(null)
  const drawerRef = useRef<HTMLDivElement>(null)
  const menuButton = useRef<HTMLButtonElement>(null)
  const timers = useRef<number[]>([])
  /** What is typed but not sent, kept per chat. */
  const [unsent] = useState(() => new Map<string, string>())

  const all = [buddy, ...agents]
  const owner = all.find((a) => a.threads.some((t) => t.id === activeId)) ?? agents[0]
  const thread = owner.threads.find((t) => t.id === activeId)
  const title = thread?.title ?? 'New chat'
  const mine = sent[activeId] ?? []
  /** Buddy's onboarding chat: the questions take the place of its sample conversation. */
  const onboarding = activeId === SETUP_THREAD
  /** The chat's sample conversation and everything said since. */
  const turns = [...(onboarding ? [] : (CONVERSATIONS[activeId] ?? [])), ...mine]
  const busy = working.includes(activeId)
  const ownerName = owner.name.split(' - ')[0]
  const isScoutIntro = activeId === DEFAULT_THREAD



  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  /* Open on the latest turn, as the design does, and follow each new message. */
  const toBottom = useCallback((smooth: boolean) => {
    const el = scroller.current
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: smooth && !reducedMotion() ? 'smooth' : 'auto' })
  }, [])
  useLayoutEffect(() => toBottom(false), [activeId, toBottom])
  useEffect(() => {
    if (mine.length) toBottom(true)
  }, [mine.length, toBottom])

  /* What is drawn over the page (Buddy) slides over with it on a phone. */
  useEffect(() => {
    document.documentElement.style.setProperty('--page-shift', drawer ? '80vw' : '0px')
    return () => void document.documentElement.style.removeProperty('--page-shift')
  }, [drawer])

  /* The drawer: Escape closes it and focus returns to the button that opened it. */
  useEffect(() => {
    if (!drawer) return
    drawerRef.current?.querySelector<HTMLElement>('input, button')?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return
      setDrawer(false)
      menuButton.current?.focus()
    }
    const onWide = () => window.innerWidth >= 1024 && setDrawer(false)
    document.addEventListener('keydown', onKey)
    window.addEventListener('resize', onWide)
    return () => {
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('resize', onWide)
    }
  }, [drawer])

  function closeDrawer() {
    setDrawer(false)
    menuButton.current?.focus()
  }

  /** A project's page, open in place of the chat; set from a project under an agent in the sidebar. */
  const [page, setPage] = useState<ProjectPageRef | null>(null)

  /** The home page, where the app opens (after onboarding, when you come from login). Any chat or project leaves it. */
  const [place, setPlace] = useState<'home' | 'projects' | 'chat'>(startOnboarding ? 'chat' : 'home')
  const home = place === 'home'
  /** The page with every project. */
  const browsing = place === 'projects'
  const setHome = (on: boolean) => setPlace(on ? 'home' : 'chat')
  const openProjectPage = (projectId: string) => {
    setPage({ agentId: projectLead(all, projectId).id, projectId, all: true })
    setHome(false)
    setDrawer(false)
  }
  const openProjects = () => {
    setPlace('projects')
    setPage(null)
    setSide(null)
    setDrawer(false)
  }
  const goHome = () => {
    setHome(true)
    setDraft(undefined)
    setPage(null)
    setSide(null)
    setDrawer(false)
  }
  /** On home: who the box is for, and the project the chat will be filed in. */
  const [homeAgent, setHomeAgent] = useState<string>()
  const [homeProject, setHomeProject] = useState<string>()
  /** The next chat from home is incognito: listed nowhere, gone when you leave it. */
  const [incognito, setIncognito] = useState(false)

  const select = (next: Thread) => {
    setActiveId(next.id)
    setHome(false)
    setPage(null)
    setDrawer(false)
  }

  const editThreads = (fn: (threads: Thread[]) => Thread[], agentId?: string) => {
    if (!agentId || agentId === 'buddy') setBuddy((b) => ({ ...b, threads: fn(b.threads) }))
    if (agentId !== 'buddy') setAgents((list) => list.map((a) => (!agentId || a.id === agentId ? { ...a, threads: fn(a.threads) } : a)))
  }

  /** Something was just said in a chat: it becomes its agent's newest, ahead of others from today. */
  const bump = (id: string, change: (t: Thread) => Thread) =>
    editThreads((ts) => {
      const t = ts.find((x) => x.id === id)
      return t ? [{ ...change(t), age: 0, at: 'Now' }, ...ts.filter((x) => x.id !== id)] : ts
    })

  const rename = (id: string, name: string) => editThreads((ts) => ts.map((t) => (t.id === id ? { ...t, title: name } : t)))

  const remove = (id: string) => {
    editThreads((ts) => ts.filter((t) => t.id !== id))
    if (id === activeId) {
      const next = all.flatMap((a) => a.threads).find((t) => t.id !== id)
      if (next) setActiveId(next.id)
    }
  }

  /** Agents kept at the top of the sidebar's list, newest pin first. */
  const [pinnedAgents, setPinnedAgents] = useState<string[]>([])
  const pinAgent = (id: string, pin: boolean) => setPinnedAgents((p) => (pin ? [id, ...p.filter((x) => x !== id)] : p.filter((x) => x !== id)))

  /** Deletes an agent and its chats (confirmed in the sidebar). If one of them was open, home opens instead. */
  const deleteAgent = (id: string) => {
    const gone = agents.find((a) => a.id === id)
    if (!gone) return
    const ids = gone.threads.map((t) => t.id)
    setAgents((list) => list.filter((a) => a.id !== id))
    setPinnedAgents((p) => p.filter((x) => x !== id))
    setWorking((w) => w.filter((x) => !ids.includes(x)))
    setDone((d) => d.filter((x) => !ids.includes(x)))
    if (homeAgent === id) setHomeAgent(undefined)
    if (ids.includes(activeId) || page?.agentId === id) {
      const next = all.flatMap((a) => a.threads).find((t) => !ids.includes(t.id) && t.id !== SETUP_THREAD) ?? buddy.threads[0]
      if (next) setActiveId(next.id)
      goHome()
    }
  }

  const newChat = (agentId: string = owner.id, project?: string, incognito?: boolean) => {
    const fresh: Thread = { id: `chat-${Date.now()}`, title: 'New chat', project, age: 0, at: 'Now', incognito }
    editThreads((ts) => [fresh, ...ts], agentId)
    setActiveId(fresh.id)
    setHome(false)
    setPage(null)
    setDrawer(false)
    return fresh.id
  }

  /* Projects: workspace-wide, assigned per agent. A chat is filed under at most one of its agent's projects. */
  const [projects, setProjects] = useState(WORKSPACE_PROJECTS)
  const [assigning, setAssigning] = useState<string | null>(null)
  /**
   * The column on the right: the agent's own panel, or its chat history. One at
   * a time. Both follow the agent you are with and stay until closed.
   */
  const [side, setSide] = useState<'agent' | 'history' | null>(null)
  /** How the history was opened: `n` makes a fresh start of each opening. */
  const [historyOpts, setHistoryOpts] = useState<{ n: number; query?: string; everyone?: boolean }>({ n: 0 })
  const openHistory = (opts: { query?: string; everyone?: boolean } = {}) => {
    setHistoryOpts((o) => ({ ...opts, n: o.n + 1 }))
    setSide('history')
  }
  const historyButton = useRef<HTMLButtonElement>(null)
  const closeHistory = useCallback(() => {
    setSide(null)
    historyButton.current?.focus()
  }, [])

  /** Filing a chat under a project its agent doesn't have yet gives the agent that project. */
  const moveThread = (threadId: string, project?: string) => {
    const agent = all.find((a) => a.threads.some((t) => t.id === threadId))
    if (agent && project && !agent.projects?.includes(project)) updateAgent(agent.id, { projects: [...(agent.projects ?? []), project] })
    editThreads((ts) => ts.map((t) => (t.id === threadId ? { ...t, project } : t)))
  }

  const createProject = (name: string) => {
    const same = projects.find((p) => p.name.toLowerCase() === name.toLowerCase())
    if (same) return same.id
    const fresh = { id: `project-${Date.now()}`, name }
    setProjects((list) => [...list, fresh])
    return fresh.id
  }

  /** Saves an agent's projects. Chats in a project it lost stay with the agent, loose. */
  const assignProjects = (agentId: string, ids: string[], created: Project[]) => {
    if (created.length) setProjects((list) => [...list, ...created])
    const agent = all.find((a) => a.id === agentId)
    if (agent) updateAgent(agentId, { projects: ids, threads: agent.threads.map((t) => (t.project && !ids.includes(t.project) ? { ...t, project: undefined } : t)) })
    setAssigning(null)
  }

  const removeProject = (agentId: string, projectId: string) => {
    const agent = all.find((a) => a.id === agentId)
    if (agent) assignProjects(agentId, (agent.projects ?? []).filter((id) => id !== projectId), [])
  }

  const renameProject = (projectId: string, name: string) => setProjects((list) => list.map((p) => (p.id === projectId ? { ...p, name } : p)))

  const say = (id: string, turn: Turn) => setSent((s) => ({ ...s, [id]: [...(s[id] ?? []), turn] }))
  /* Chats an agent has finished in that you haven't seen since: marked in the
     sidebar and the chat lists until you open them. */
  const [done, setDone] = useState<string[]>([])
  const seen = (id: string) => setDone((d) => (d.includes(id) ? d.filter((x) => x !== id) : d))
  /** The chat in front of you now, for work that ends later; none on a project's page or in a hidden tab. */
  const inView = useRef<string | null>(null)
  useEffect(() => {
    const look = () => {
      inView.current = home || browsing || page || document.hidden ? null : activeId
      if (inView.current) seen(inView.current)
    }
    look()
    document.addEventListener('visibilitychange', look)
    return () => document.removeEventListener('visibilitychange', look)
  }, [activeId, page, home, browsing])

  /* Leaving an incognito chat deletes it. */
  useEffect(() => {
    const keep = home || browsing || page ? '' : activeId
    editThreads((ts) => (ts.some((t) => t.incognito && t.id !== keep) ? ts.filter((t) => !t.incognito || t.id === keep) : ts))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId, page, home, browsing])

  /** What is under way in each chat, so it can be stopped. */
  const runs = useRef<Record<string, number[]>>({})
  const stop = (id: string) => {
    runs.current[id]?.forEach(clearTimeout)
    runs.current[id] = []
    setWorking((w) => w.filter((x) => x !== id))
  }

  /** An agent is done: it answers, sounds, and is marked. If you are watching, the mark goes by itself. */
  const finish = (id: string, text: string[], extra?: Partial<Turn>) => {
    say(id, { from: 'agent', text, ...extra })
    bump(id, (t) => ({ ...t, preview: text[0] }))
    /* Siera's sample task is always under way: it answers, and carries on. */
    if (ENDLESS.includes(id)) return
    setWorking((w) => w.filter((x) => x !== id))
    setDone((d) => (d.includes(id) ? d : [...d, id]))
    playDone()
    if (inView.current === id) timers.current.push(window.setTimeout(() => inView.current === id && seen(id), DONE_MS))
  }

  /* Invoice chaser is working when the page opens and finishes a little later, to show the done state beside Siera's working one. */
  useEffect(() => {
    const t = window.setTimeout(() => finish('november', NOVEMBER_DONE), FIRST_DONE_MS)
    runs.current.november = [t]
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /** How many answers each agent has given, to go through its sample replies in turn. */
  const answered = useRef<Record<string, number>>({})

  /** Sets the agent working on a chat; when it is done it answers there. */
  const work = (id: string, agentId: string, answer?: string[], done?: () => Partial<Turn>) => {
    setWorking((w) => (w.includes(id) ? w : [...w, id]))
    const t = window.setTimeout(() => {
        const n = answered.current[agentId] ?? 0
        const options = REPLIES[agentId] ?? REPLIES.default
        const text = answer ?? options[n % options.length]
        if (!answer) answered.current[agentId] = n + 1
        finish(id, text, done?.())
      }, WORK_MS)
    timers.current.push(t)
    runs.current[id] = [...(runs.current[id] ?? []), t]
  }

  /** Sending a message sets the agent working on that chat until it replies. */
  const send = (text: string) => {
    const id = activeId
    say(id, { from: 'you', text: [text] })
    /* The chat (and its project) moves to the top of every most-recent-first list. A new chat is named after its first message. */
    bump(id, (t) => ({ ...t, title: t.title === 'New chat' ? shorten(text) : t.title, preview: `You: ${text}` }))
    if (owner.id === 'buddy' && create(id, text)) return
    work(id, owner.id)
  }

  /* Buddy is the super agent: it makes other agents, by asking what the agent
     should do and then what to call it. Keyed by the chat it happens in. */
  const [making, setMaking] = useState<Record<string, { task?: string }>>({})
  const ASK_TASK = 'What should the new agent take off your hands?'

  /** Create agent: home, with the request already in the box, ready to send. */
  const [draft, setDraft] = useState<{ text: string; n: number }>()
  const startCreate = () => {
    goHome()
    setDraft((d) => ({ text: CREATE_PROMPT, n: (d?.n ?? 0) + 1 }))
  }

  /** One answer on the way to a new agent. False when this chat isn't making one. */
  const create = (id: string, text: string) => {
    const step = making[id]
    if (!step) {
      if (!/\b(create|make|build|set up|add|need|want)\b.*\bagent\b/i.test(text)) return false
      setMaking((m) => ({ ...m, [id]: {} }))
      work(id, 'buddy', [`Happy to. ${ASK_TASK}`])
      return true
    }
    if (!step.task) {
      setMaking((m) => ({ ...m, [id]: { task: text } }))
      work(id, 'buddy', ['Got it, I can make an agent for that.', 'What would you like to call it?'])
      return true
    }
    const name = text.replace(/[.!]+$/, '').slice(0, 40).trim()
    const agentId = `agent-${Date.now()}`
    const look = { shape: AVATAR_SHAPES[agents.length % AVATAR_SHAPES.length].id, color: AVATAR_COLORS[(agents.length * 3 + 1) % AVATAR_COLORS.length].id }
    const hello = `Hi, I’m ${name}. Buddy told me what you need.`
    setMaking(({ [id]: _done, ...rest }) => rest)
    work(id, 'buddy', [`${name} is ready.`, 'You’ll find it in your list of agents. Open it to add routines and skills, or just write to it.'], () => {
      setAgents((list) => [{ id: agentId, name, look, avatar: avatarSrc(look), about: step.task, visibility: 'Only me', threads: [{ id: `${agentId}-hello`, title: 'Getting started', age: 0, at: 'Now', preview: hello }] }, ...list])
      say(`${agentId}-hello`, { from: 'agent', text: [hello, `My job: ${step.task}`, 'What should I start with?'] })
      /* Buddy's history keeps the agents it made under their names. */
      editThreads((ts) => ts.map((t) => (t.id === id ? { ...t, title: `${name} created` } : t)), 'buddy')
      return { open: agentId }
    })
    return true
  }

  /* Onboarding (lib/onboarding.ts): three questions in Buddy's chat. Skipping
     any of them goes home; the chat itself, or the setup card in notifications,
     picks up at the first question still open. */
  const [setup, setSetup] = useState<SetupAnswers>({})
  /** The question on screen, or SETUP_DONE once all three are answered. */
  const [setupStep, setSetupStep] = useState(0)
  /** Tools ticked on the third question, so the chat box can add to them. */
  const [setupTools, setSetupTools] = useState<string[]>([])
  const answerSetup = (patch: SetupAnswers) => {
    const next = { ...setup, ...patch }
    const step = nextOpen(next, setupStep)
    setSetup(next)
    setSetupStep(step)
    if (patch.tools) setSetupTools(patch.tools)
    bump(SETUP_THREAD, (t) => ({ ...t, preview: step === SETUP_DONE ? 'You’re all set to explore Klax!' : question(step, next) }))
  }
  /** A typed answer, from the chat box. */
  const answerTyped = (text: string) => {
    if (setupStep === 0) answerSetup({ name: text.slice(0, 60) })
    else if (setupStep === 1) answerSetup({ team: text.slice(0, 60) })
    else answerSetup({ tools: [...setupTools, ...text.split(/,|&| and /).map((t) => t.trim()).filter((t) => t && !setupTools.includes(t))] })
  }
  const resumeSetup = () => {
    setSetupStep(firstOpen(setup))
    const t = buddy.threads.find((x) => x.id === SETUP_THREAD)
    if (t) select(t)
  }
  const inSetup = onboarding && setupStep < SETUP_DONE
  /* Each answer adds to the chat: stay on the newest. */
  useEffect(() => {
    if (onboarding) toBottom(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setupStep])

  const decide = (appId: string, d: Decision) => {
    setDecisions((prev) => ({ ...prev, [appId]: d }))
    if (d === 'connecting') timers.current.push(window.setTimeout(() => setDecisions((prev) => ({ ...prev, [appId]: 'connected' })), CONNECT_MS))
  }

  const settled = INTEGRATION_REQUESTS.filter((a) => ['connected', 'rejected'].includes(decisions[a.id] ?? 'pending'))
  const connected = INTEGRATION_REQUESTS.filter((a) => decisions[a.id] === 'connected')

  /* On a laptop the sidebar is pinned and can fold away; below lg it is a drawer. */
  const [collapsed, setCollapsed] = useState(false)

  /** An agent as the lists show it: without incognito chats. */
  const listed = (a: ChatAgent) => (a.threads.some((t) => t.incognito) ? { ...a, threads: a.threads.filter((t) => !t.incognito) } : a)

  /* Shared by both sidebars, the pinned one and the drawer. */
  /* Buddy tells what is going on from the sidebar's cards while they show, and is free on the home page otherwise. */
  /* Folded by default: the cards open from the sidebar's "working" line (or the phone's icon), and Buddy stays home until then. */
  const [workHidden, setWorkHidden] = useState(true)
  const [searchOpen, setSearchOpen] = useState(false)
  const [workReady, setWorkReady] = useState(false)
  useEffect(() => {
    const t = window.setTimeout(() => setWorkReady(true), GREET_MS)
    return () => clearTimeout(t)
  }, [])
  const [wide, setWide] = useState(() => window.matchMedia(WIDE).matches)
  useEffect(() => {
    const q = window.matchMedia(WIDE)
    const on = () => setWide(q.matches)
    q.addEventListener('change', on)
    return () => q.removeEventListener('change', on)
  }, [])
  const hasWork = workReady && all.some((a) => listed(a).threads.some((t) => working.includes(t.id) || done.includes(t.id)))
  const buddyOnCards = hasWork && !workHidden && (wide ? !collapsed : drawer)

  const [pins, setPins] = useState(loadPins)
  const [view, setView] = useState(loadView)
  const changeView = (next: SidebarView) => {
    setView(next)
    saveView(next)
  }
  const changePins = (next: string[]) => {
    setPins(next)
    savePins(next)
  }

  const sidebar = (onClose?: () => void) => (
    <ChatSidebar onCollapse={onClose ? undefined : () => setCollapsed(true)} buddy={listed(buddy)} agents={agents.map(listed)} activeId={home || browsing ? '' : activeId} working={working} done={done} onSelect={select} onRename={rename} onDelete={remove} onNewChat={(agent, project) => newChat(agent.id, project)} onHome={goHome} onProjects={openProjects} browsing={browsing} workHidden={workHidden} here={onClose ? !wide && drawer : wide && !collapsed} workReady={workReady} onWorkHidden={setWorkHidden} pins={pins} onPins={changePins} onCreateAgent={startCreate} pinnedAgents={pinnedAgents} onPinAgent={pinAgent} onDeleteAgent={deleteAgent} onCreateProject={createProject} projects={projects} onMoveThread={moveThread} onRenameProject={renameProject} onRemoveProject={(agent, id) => removeProject(agent.id, id)} page={page ?? undefined} view={view} onView={changeView} onOpenProject={(agent, projectId, forAll) => {
      setPage({ agentId: agent.id, projectId, all: forAll })
      setHome(false)
      setDrawer(false)
    }} onOpenSearch={() => {
      setDrawer(false)
      setSearchOpen(true)
    }} onSearchChats={(query) => {
      setDrawer(false)
      openHistory({ query, everyone: true })
    }} onSettings={openSettings} bell={bell} onClose={onClose} />
  )

  /* Scout's introduction is sample content; it keeps its sender even after Scout is deleted. */
  const scout = agents.find((a) => a.id === 'scout') ?? CHAT_AGENTS.find((a) => a.id === 'scout')!
  /* On a project page the header's history and new chat act for the agent the page was opened from. */
  const pageMembers = page ? all.filter((a) => a.projects?.includes(page.projectId)) : []
  const pageAgent = page ? (pageMembers.find((a) => a.id === page.agentId) ?? pageMembers[0] ?? all.find((a) => a.id === page.agentId)) : undefined
  const pageProject = page ? projects.find((p) => p.id === page.projectId) : undefined
  const lead = pageAgent ?? owner
  const leadProject = pageProject?.id ?? thread?.project

  useEffect(() => {
    document.title = home ? 'Home · Klax' : browsing ? 'Projects · Klax' : `${pageProject?.name ?? title} · Klax`
  }, [title, pageProject?.name, home, browsing])

  /** The project page's composer: the first message starts a new chat in the project and opens it. */
  const startInProject = (text: string) => {
    if (!pageAgent || !pageProject) return
    if (!pageAgent.projects?.includes(pageProject.id)) updateAgent(pageAgent.id, { projects: [...(pageAgent.projects ?? []), pageProject.id] })
    const id = newChat(pageAgent.id, pageProject.id)
    editThreads((ts) => ts.map((t) => (t.id === id ? { ...t, title: shorten(text), preview: `You: ${text}` } : t)), pageAgent.id)
    say(id, { from: 'you', text: [text] })
    work(id, pageAgent.id)
  }

  /* Starting from home. With nobody chosen the message is a job for Buddy, who builds an agent for it. */
  const startFromHome = (text: string) => {
    const target = all.find((a) => a.id === homeAgent) ?? buddy
    const project = incognito ? undefined : homeProject
    if (project && !target.projects?.includes(project)) updateAgent(target.id, { projects: [...(target.projects ?? []), project] })
    const id = newChat(target.id, project, incognito)
    editThreads((ts) => ts.map((t) => (t.id === id ? { ...t, title: shorten(text), preview: `You: ${text}` } : t)), target.id)
    say(id, { from: 'you', text: [text] })
    if (target.id !== 'buddy') work(id, target.id)
    else if (text === CREATE_PROMPT) {
      setMaking((m) => ({ ...m, [id]: {} }))
      work(id, 'buddy', [`Happy to. ${ASK_TASK}`])
    } else {
      setMaking((m) => ({ ...m, [id]: { task: text } }))
      work(id, 'buddy', ['Got it, I can make an agent for that.', 'What would you like to call it?'])
    }
    setDraft(undefined)
    setIncognito(false)
    setHomeAgent(undefined)
    setHomeProject(undefined)
  }

  /** A ready-made agent: added to your agents the first time, then opened. */
  const openTemplate = (t: AgentTemplate) => {
    const have = agents.find((a) => a.id === t.id)
    if (have) return have.threads[0] ? select(have.threads[0]) : void newChat(have.id)
    const thread: Thread = { id: `${t.id}-hello`, title: 'Getting started', age: 0, at: 'Now', preview: `Hi, I’m ${t.name}.` }
    setAgents((list) => [{ id: t.id, name: t.name, look: t.look, avatar: avatarSrc(t.look), about: t.about, visibility: 'Only me', threads: [thread] }, ...list])
    say(thread.id, { from: 'agent', text: [`Hi, I’m ${t.name}.`, `${t.about}.`, `I work with ${t.apps.map((a) => a.name).join(', ')}. What should we start with?`] })
    select(thread)
  }

  /** Which agents are in a project. One that leaves takes its conversations out of it. */
  const setMembers = (projectId: string, ids: string[]) =>
    all.forEach((a) => {
      const on = ids.includes(a.id)
      if (on === !!a.projects?.includes(projectId)) return
      if (on) updateAgent(a.id, { projects: [...(a.projects ?? []), projectId] })
      else updateAgent(a.id, { projects: a.projects?.filter((p) => p !== projectId), threads: a.threads.map((t) => (t.project === projectId ? { ...t, project: undefined } : t)) })
    })
  /** Where the project page puts its own actions in the header. */
  const [pageActions, setPageActions] = useState<HTMLElement | null>(null)

  const updateProject = (projectId: string, patch: Partial<Project>) => setProjects((list) => list.map((p) => (p.id === projectId ? { ...p, ...patch } : p)))
  /** The open chat's project, while its agent still works in it. */
  const currentProject = thread?.project && owner.projects?.includes(thread.project) ? projects.find((p) => p.id === thread.project) : undefined

  /* The gear and the account menu open the full-screen Settings already built
     (src/pages/settings/AdminSettings.tsx): the user's own pages at #personal/…,
     the organisation's at #admin/…. Its Back button returns here. */
  const openSettings = (section: SettingsSection) => {
    window.location.hash = SETTINGS_ROUTE[section]
  }

  /* Notifications open from the bell in the sidebar header. */
  const feed = useNotifications(setupCount(setup))
  const [bellOpen, setBellOpen] = useState(false)
  const bellTrigger = useRef<HTMLButtonElement | null>(null)
  const closeBell = useCallback(() => {
    setBellOpen(false)
    bellTrigger.current?.focus()
  }, [])
  const bell = {
    urgent: feed.urgent,
    unread: feed.unread,
    open: bellOpen,
    onToggle: (trigger: HTMLButtonElement) => {
      bellTrigger.current = trigger
      setBellOpen((o) => !o)
    },
  }

  /* The agent's side panel, opened from its name in the header. It follows the
     agent of the open chat, Buddy included; only Buddy's face can't be changed. */
  const agentButton = useRef<HTMLButtonElement>(null)
  const shown = side === 'history' ? 'history' : side === 'agent' && !page && !home && !browsing ? 'agent' : null
  /* What the column holds; on the way out, what it held, until it has closed. */
  const [held, setHeld] = useState<{ kind: 'agent' | 'history'; id: string } | null>(null)
  useEffect(() => {
    if (shown) return setHeld({ kind: shown, id: lead.id })
    const t = window.setTimeout(() => setHeld(null), PANEL_MS)
    return () => clearTimeout(t)
  }, [shown, lead.id])
  const slot = shown ? { kind: shown, id: lead.id } : held
  const slotAgent = slot && all.find((a) => a.id === slot.id)

  /* The chat narrows as the panel opens, so its text gets taller: if you were
     reading the latest message, stay on it. */
  useLayoutEffect(() => {
    const el = scroller.current
    if (!el) return
    el.scrollTop = el.scrollHeight
    let atEnd = true
    const onScroll = () => (atEnd = el.scrollHeight - el.scrollTop - el.clientHeight < 12)
    const ro = new ResizeObserver(() => {
      if (atEnd) el.scrollTop = el.scrollHeight
    })
    el.addEventListener('scroll', onScroll, { passive: true })
    ro.observe(el)
    if (el.firstElementChild) ro.observe(el.firstElementChild)
    return () => {
      el.removeEventListener('scroll', onScroll)
      ro.disconnect()
    }
  }, [page, home])

  const updateAgent = (id: string, patch: Partial<ChatAgent>) => (id === 'buddy' ? setBuddy((b) => ({ ...b, ...patch })) : setAgents((list) => list.map((a) => (a.id === id ? { ...a, ...patch } : a))))

  /** Running a routine by hand starts its own chat, filed with the routine's other runs; you stay where you are. */
  const runRoutine = (agentId: string, r: Routine) => {
    const id = `run-${Date.now()}`
    const day = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
    editThreads((ts) => [{ id, title: `${r.name} · ${day}`, routine: true, age: 0, at: 'Now', preview: 'Routine run: started by you.' }, ...ts], agentId)
    say(id, { from: 'agent', text: [`Running “${r.name}” now.`] })
    work(id, agentId, [`Routine run: “${r.name}” finished.`, 'Everything is up to date. I’ll run it again on schedule.'])
  }

  return (
    <div className="relative flex h-dvh w-full overflow-hidden bg-canvas text-grey-900">
      <SkipLink targetId={COMPOSER_ID} />
      <p role="status" className="sr-only">
        {done.map((id) => all.find((a) => a.threads.some((t) => t.id === id))).map((a) => a && `${a.name.split(' - ')[0]} is done. `)}
      </p>

      <aside className={`hidden shrink-0 border-r border-solid border-rule lg:w-[280px] ${collapsed ? '' : 'lg:block'}`}>{sidebar()}</aside>

      {/* Below lg the list is a drawer. It stays mounted so its state (search,
          open groups) survives closing it; `invisible` takes it out of the tab
          order once the slide has finished. On a phone it takes 80% of the screen
          and the page slides over to make room, as the right panel does on the web. */}
      <div className={`fixed inset-0 z-40 lg:hidden ${drawer ? '' : 'pointer-events-none'}`}>
        <div aria-hidden onClick={() => setDrawer(false)} className={`absolute inset-0 bg-grey-950/40 transition-opacity duration-300 motion-reduce:transition-none ${drawer ? 'opacity-100' : 'opacity-0'}`} />
        <div
          ref={drawerRef}
          role="dialog"
          aria-modal="true"
          aria-label="Chats"
          className={`absolute inset-y-0 left-0 w-[280px] max-[559px]:w-[80vw] border-r border-solid border-rule shadow-[var(--shadow-lifted)] transition-[translate,visibility] duration-300 ease-[var(--ease-out-expo)] motion-reduce:transition-none ${
            drawer ? 'visible translate-x-0' : 'invisible -translate-x-full'
          }`}
        >
          {sidebar(closeDrawer)}
        </div>
      </div>

      <main className={`@container/main relative flex min-w-0 flex-1 flex-col max-[559px]:transition-[translate] max-[559px]:duration-300 max-[559px]:ease-[var(--ease-out-expo)] motion-reduce:transition-none ${drawer ? 'max-[559px]:translate-x-[80vw]' : ''}`}>
        {/* Over a chat the header floats and lets the conversation scroll beneath it, faded
            out by the canvas before it reaches the title. A project's page has its own
            title, so there the header stays in the flow. The sides are equal from `sm`
            up, which keeps the title in the true middle. */}
        <header
          className={`grid h-[60px] w-full shrink-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-[8px] px-[12px] sm:h-[72px] @lg/main:grid-cols-[1fr_minmax(0,auto)_1fr] @xl/main:px-[24px] @4xl/main:px-[38px] ${
            page || home || browsing ? 'relative' : 'pointer-events-none absolute inset-x-0 top-0 z-20 [&>*]:pointer-events-auto'
          }`}
        >
          {/* Stops short of the scrollbar, so the bar stays clear. */}
          {!page && !home && !browsing && <div aria-hidden className="pointer-events-none! absolute top-0 right-[14px] left-0 -z-10 h-[88px] bg-linear-to-b from-canvas from-55% to-transparent sm:h-[104px]" />}
          <div className="pointer-events-none! flex min-w-0 items-center *:pointer-events-auto">
          <button
            ref={menuButton}
            type="button"
            onClick={() => (window.innerWidth >= 1024 ? setCollapsed(false) : setDrawer(true))}
            aria-label="Open chat list"
            aria-expanded={drawer}
            title="Chats"
            className={`flex size-[40px] shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-control)] text-grey-950 transition-colors hover:bg-grey-50 hover:text-grey-950 ${collapsed ? '' : 'lg:hidden'} ${ring}`}
          >
            <PanelLeft size={20} strokeWidth={1.6} aria-hidden />
          </button>
          {page && (
            <button type="button" onClick={openProjects} className={`flex h-[34px] min-w-0 cursor-pointer items-center gap-[6px] rounded-[var(--radius-xs)] px-[8px] text-sm text-grey-600 transition-colors hover:bg-grey-50 hover:text-grey-950 ${collapsed ? '' : 'lg:-ml-[8px]'} ${ring}`}>
              <ArrowLeft size={16} strokeWidth={1.6} aria-hidden className="shrink-0" />
              <span className="truncate">All projects</span>
            </button>
          )}
          </div>
          {/* Who you are talking to, on white. Opens the agent's side panel. */}
          <div className="pointer-events-none! flex min-w-0 justify-center *:pointer-events-auto">
            {!page && !home && !browsing && (
              <h1 className="flex max-w-full min-w-0">
                <button
                  ref={agentButton}
                  type="button"
                  onClick={() => setSide((o) => (o === 'agent' ? null : 'agent'))}
                  aria-expanded={shown === 'agent'}
                  title={`${owner.name}: edit agent`}
                  className={`flex h-[38px] max-w-[320px] min-w-0 cursor-pointer items-center gap-[8px] rounded-[var(--radius-pill)] border-[0.25px] border-solid border-grey-200 pr-[16px] pl-[6px] text-sm font-medium text-grey-950 transition-colors hover:bg-grey-50 ${shown === 'agent' ? 'bg-grey-50' : 'bg-surface'} ${ring}`}
                >
                  {owner.avatar ? <img src={owner.avatar} alt="" width={26} height={26} className="size-[26px] shrink-0 rounded-[var(--radius-pill)] object-cover" /> : <BuddyFace size="sm" className="-mx-[1px]" />}
                  <span className="truncate">{owner.name.split(' - ')[0]}</span>
                </button>
              </h1>
            )}
          </div>
          <div className="flex shrink-0 items-center justify-self-end gap-[10px]">
            {home ? (
              <>
                {/* The next chat leaves no trace. */}
                <button
                  type="button"
                  onClick={() => setIncognito((on) => !on)}
                  aria-pressed={incognito}
                  aria-label="Incognito chat"
                  title={incognito ? 'Incognito is on' : 'Incognito chat'}
                  className={`flex size-[34px] cursor-pointer items-center justify-center rounded-[var(--radius-card)] border-[0.25px] border-solid transition-colors ${incognito ? 'border-grey-950 bg-grey-950 text-white hover:bg-grey-800' : 'border-grey-200 bg-surface text-grey-950 hover:bg-grey-50'} ${ring}`}
                >
                  <TintIcon src={iconIncognito} size={20} />
                </button>
                {/* The organisation is chosen from home only. */}
            <MenuButton
              label={`Workspace: ${workspace}`}
              title={workspace}
              buttonClass="flex h-[34px] cursor-pointer items-center gap-[2px] rounded-[var(--radius-card)] pr-[2px] text-grey-600 transition-colors hover:text-grey-950"
              menuClass="top-[calc(100%+6px)] right-0"
              items={[{ label: workspace, selected: true, onSelect: () => {} }]}
            >
              <span className="flex size-[34px] items-center justify-center rounded-[var(--radius-card)] border-[0.25px] border-solid border-grey-200 bg-surface">
                <img src={workspaceLogo} alt="" width={19} height={20} className="h-[20px] w-[19px]" />
              </span>
              <ChevronDown size={16} strokeWidth={1.6} aria-hidden />
            </MenuButton>
              </>
            ) : browsing ? null : (
              <>
                {page && <span ref={setPageActions} className="flex items-center gap-[10px]" />}
                {thread?.incognito && !page && (
                  <span className="flex h-[34px] items-center gap-[6px] rounded-[var(--radius-card)] bg-grey-950 px-[10px] text-xs font-medium text-white" title="This chat won’t be saved">
                    <TintIcon src={iconIncognito} size={16} />
                    <span className="hidden @xl/main:inline">Incognito</span>
                  </span>
                )}
            {/* This agent's chat history, in the column on the right. */}
            <button
              ref={historyButton}
              type="button"
              onClick={() => (shown === 'history' ? setSide(null) : openHistory())}
              aria-label={`Chat history with ${lead.name}`}
              aria-expanded={shown === 'history'}
              title="Chat history"
              className={`flex size-[34px] cursor-pointer items-center justify-center rounded-[var(--radius-card)] border-[0.25px] border-solid border-grey-200 transition-colors hover:bg-grey-50 hover:text-grey-950 ${shown === 'history' ? 'bg-grey-50 text-grey-950' : 'bg-surface text-grey-950'} ${ring}`}
            >
              <Clock4 size={18} strokeWidth={1.6} aria-hidden />
            </button>
            {!page && (
            <button type="button" onClick={() => newChat(lead.id, leadProject)} aria-label={`New chat with ${lead.name}${leadProject ? ' in this project' : ''}`} title="New chat" className={`flex size-[34px] cursor-pointer items-center justify-center rounded-[var(--radius-card)] border-[0.25px] border-solid border-grey-200 bg-surface text-grey-950 transition-colors hover:bg-grey-50 hover:text-grey-950 ${ring}`}>
              <Plus size={18} strokeWidth={1.6} aria-hidden />
            </button>
            )}
              </>
            )}
          </div>
        </header>

        {home ? (
          <AgentHome
            userName={setup.name ? firstWord(setup.name) : firstName(member.name)}
            agents={agents}
            agent={agents.find((a) => a.id === homeAgent)}
            onAgent={setHomeAgent}
            projects={projects}
            project={projects.find((p) => p.id === homeProject)}
            onProject={setHomeProject}
            models={CHAT_MODELS}
            incognito={incognito}
            buddyAway={buddyOnCards}
            draft={draft}
            onSend={startFromHome}
            onTemplate={openTemplate}
          />
        ) : browsing ? (
          <ProjectsPage
            projects={projects}
            agents={all.map(listed)}
            working={working}
            done={done}
            onOpen={openProjectPage}
            onCreate={(name, brief, ids) => {
              const id = createProject(name)
              if (brief) updateProject(id, { brief })
              setMembers(id, [...all.filter((a) => a.projects?.includes(id)).map((a) => a.id), ...ids])
              setPage({ agentId: ids[0] ?? 'buddy', projectId: id, all: true })
              setHome(false)
            }}
          />
        ) : page && pageAgent && pageProject ? (
          <ProjectPage
            key={page.projectId}
            actions={pageActions}
            done={done}
            onAgent={(id) => setPage({ ...page, agentId: id })}
            onNewChat={(a) => newChat(a.id, pageProject.id)}
            onMembers={(ids) => setMembers(pageProject.id, ids)}
            project={pageProject}
            agent={pageAgent}
            agents={all.map(listed)}
            working={working}
            models={CHAT_MODELS}
            onSelect={(t) => select(t)}
            onStart={startInProject}
            onUpdate={(patch) => updateProject(pageProject.id, patch)}
            onRenameThread={rename}
            onMoveOut={(id) => moveThread(id, undefined)}
            onDeleteThread={remove}
          />
        ) : (
        <>
        <div ref={scroller} className="min-h-0 flex-1 scroll-pt-[80px] overflow-y-auto [scrollbar-gutter:stable] [scrollbar-width:thin]">
          <div className={`mx-auto flex w-full max-w-[816px] flex-col gap-[32px] px-[16px] pt-[76px] pb-[40px] sm:pt-[92px] @xl/main:gap-[40px] @xl/main:px-[32px] ${onboarding && setupStep === 0 && !mine.length ? 'min-h-full' : ''}`}>
            {onboarding ? (
              setupStep === 0 ? <SetupHero /> : <SetupTranscript answers={setup} upTo={setupStep} at={thread?.at ?? REPLY_TIME} />
            ) : isScoutIntro ? (
              <>
                <AgentMessage name={scout.name.split(' - ')[0]} avatar={scout.avatar!} actions={<MessageActions speech={plain([...SCOUT_INTRO, ...SCOUT_ASKS, ...SCOUT_CLOSE])} details={`${scout.name.split(' - ')[0]} · ${REPLY_TIME}`} />}>
                  <div className="flex max-w-[68ch] flex-col gap-[16px] px-0 text-sm/[var(--leading-relaxed)] text-grey-900 @xl/main:px-[16px] @xl/main:pt-[4px]">
                    {SCOUT_INTRO.map((row, i) => (
                      <p key={i}>
                        <RichText parts={row} />
                      </p>
                    ))}
                    <ol className="flex list-decimal flex-col gap-[4px] pl-[22px] marker:text-grey-600">
                      {SCOUT_ASKS.map((row, i) => (
                        <li key={i} className="pl-[2px]">
                          <RichText parts={row} />
                        </li>
                      ))}
                    </ol>
                    {SCOUT_CLOSE.map((row, i) => (
                      <p key={i}>
                        <RichText parts={row} />
                      </p>
                    ))}
                  </div>
                </AgentMessage>

                <UserMessage text={USER_REPLY} />

                <AgentMessage name={scout.name.split(' - ')[0]} avatar={scout.avatar!} actions={<MessageActions speech={APPROVAL_LEAD} details={`${scout.name.split(' - ')[0]} · ${REPLY_TIME}`} />}>
                  <p className="text-sm/[var(--leading-relaxed)] text-grey-900 @xl/main:px-[16px]">{APPROVAL_LEAD}</p>
                  <ul aria-label="Apps Scout is asking to use" className="flex max-w-[706px] flex-col gap-[8px]">
                    {INTEGRATION_REQUESTS.map((app) => (
                      <ConnectionCard key={app.id} app={app} decision={decisions[app.id] ?? 'pending'} onDecide={(d) => decide(app.id, d)} />
                    ))}
                  </ul>
                  <p role="status" className={settled.length === INTEGRATION_REQUESTS.length ? "text-xs/[var(--leading-relaxed)] text-grey-600 sm:px-[2px]" : "sr-only"}>
                    {settled.length === INTEGRATION_REQUESTS.length &&
                      (connected.length === 0
                        ? 'No apps connected. Scout will work from what you share in this chat.'
                        : `${connected.length} of ${INTEGRATION_REQUESTS.length} apps connected${connected.length < INTEGRATION_REQUESTS.length ? '. Scout will work with what it has.' : '. Scout is ready to start.'}`)}
                  </p>
                </AgentMessage>
              </>
            ) : (
              turns.length === 0 && !busy && <EmptyChat agent={owner} project={currentProject} />
            )}

            {turns.map((turn, i) =>
              turn.from === 'you' ? (
                <UserMessage key={i} text={turn.text.join('\n\n')} />
              ) : (
                <AgentMessage key={i} name={ownerName} avatar={owner.avatar} actions={<MessageActions speech={[...turn.text, ...(turn.list ?? []), turn.close ?? ''].join('. ')} details={`${ownerName} · ${thread?.at ?? REPLY_TIME}`} />}>
                  <div className="flex max-w-[68ch] flex-col gap-[12px] text-sm/[var(--leading-relaxed)] text-grey-900 @xl/main:px-[16px]">
                    {turn.text.map((line) => (
                      <p key={line}>{line}</p>
                    ))}
                    {turn.list && (
                      <ul className="flex list-disc flex-col gap-[4px] pl-[20px] marker:text-grey-500">
                        {turn.list.map((line) => (
                          <li key={line}>{line}</li>
                        ))}
                      </ul>
                    )}
                    {turn.close && <p>{turn.close}</p>}
                    {turn.open && <OpenAgent agent={agents.find((a) => a.id === turn.open)} onOpen={(a) => a.threads[0] && select(a.threads[0])} />}
                  </div>
                </AgentMessage>
              ),
            )}

            {/* What it is doing right now, the same line as in the sidebar. */}
            {busy && (
              <AgentMessage name={ownerName} avatar={owner.avatar}>
                <div role="status" aria-label={`${ownerName} is working`} className="text-sm/[var(--leading-relaxed)] @xl/main:px-[16px]">
                  <WorkingLine steps={owner.steps ?? DEFAULT_STEPS} />
                </div>
              </AgentMessage>
            )}
          </div>
        </div>

        <div id={COMPOSER_ID} tabIndex={-1} className="mx-auto w-full max-w-[768px] shrink-0 px-[8px] outline-none">
          {/* Onboarding's question, or its finish, sits on the chat box. */}
          {onboarding && (setupStep === 1 || setupStep === 2) && (
            <div className="mb-[20px] max-h-[60dvh] overflow-y-auto [scrollbar-width:thin]">
              <SetupQuestion key={setupStep} step={setupStep} answers={setup} picked={setupTools} onPick={setSetupTools} onAnswer={answerSetup} onSkip={goHome} />
            </div>
          )}
          {onboarding && setupStep === SETUP_DONE && !mine.length && <div className="mb-[20px]"><SetupFinish onTour={goHome} onStart={startCreate} /></div>}
          <ChatComposer
            key={activeId}
            initial={unsent.get(activeId)}
            onChange={(text) => unsent.set(activeId, text)}
            busy={busy}
            onStop={() => stop(activeId)}
            recipient={owner.name}
            models={CHAT_MODELS}
            projects={(owner.projects ?? []).map((id) => projects.find((p) => p.id === id)).filter((p): p is Project => !!p)}
            project={currentProject}
            onProject={thread ? (id) => moveThread(thread.id, id) : undefined}
            onAssign={() => setAssigning(owner.id)}
            defaultModel={owner.model}
            placeholder={inSetup ? SETUP_PLACEHOLDER[setupStep] : undefined}
            tab={
              onboarding && (inSetup || !mine.length) ? (
                <SetupTab
                  step={setupStep}
                  canNext={setupStep < SETUP_DONE && isAnswered(setup, setupStep) && (setupStep < 2 || setupCount(setup) === 3)}
                  onBack={() => setSetupStep((s) => Math.max(0, s - 1))}
                  onNext={() => setSetupStep((s) => s + 1)}
                  onSkip={setupStep === 0 ? goHome : undefined}
                />
              ) : undefined
            }
            onSend={inSetup ? answerTyped : send}
          />
          <p className="px-[40px] py-[12px] text-center text-xs/[var(--leading-snug)] text-grey-500">Klax can make mistakes. Check important info.</p>
        </div>
        </>
        )}

        <button type="button" aria-label="Help" title="Help" className={`absolute right-[16px] bottom-[10px] hidden size-[28px] cursor-pointer items-center justify-center rounded-[var(--radius-pill)] text-grey-500 transition-colors hover:bg-grey-50 hover:text-grey-950 sm:flex ${ring}`}>
          <CircleHelp size={20} strokeWidth={1.4} aria-hidden />
        </button>
      </main>

      {/* The agent's panel and the chat history share a column, like the sidebar:
          opening it widens this slot and the chat narrows beside it. Phones have no
          room for two columns, so there it takes the whole screen. */}
      <div
        inert={!shown}
        className={`shrink-0 overflow-clip transition-[width] duration-300 ease-[var(--ease-out-expo)] [--panel:100vw] motion-reduce:transition-none max-[559px]:fixed max-[559px]:inset-y-0 max-[559px]:right-0 max-[559px]:z-40 min-[560px]:[--panel:clamp(280px,30vw,340px)] ${shown ? 'w-(--panel)' : 'w-0'}`}
      >
        {slot && slotAgent && (
          <div className="h-full w-(--panel)">
            {slot.kind === 'history' ? (
              <ChatHistoryPanel
                key={historyOpts.n}
                agent={listed(slotAgent)}
                agents={all.map(listed)}
                projects={projects}
                activeId={home || browsing ? '' : activeId}
                working={working}
                done={done}
                query={historyOpts.query}
                everyone={historyOpts.everyone}
                onSelect={(t) => {
                  select(t)
                  /* On a phone the history fills the screen, so step out of the way of the chat. */
                  if (window.innerWidth < 560) setSide(null)
                }}
                onClose={closeHistory}
              />
            ) : (
              <AgentPanel
                agent={slotAgent}
                models={CHAT_MODELS}
                onUpdate={(patch) => updateAgent(slotAgent.id, patch)}
                onRun={(r) => runRoutine(slotAgent.id, r)}
                onClose={() => {
                  setSide(null)
                  agentButton.current?.focus()
                }}
              />
            )}
          </div>
        )}
      </div>

      {assigning && (() => {
        const agent = all.find((a) => a.id === assigning)
        return agent ? <AssignProjects agent={agent} agents={all} projects={projects} onSave={(ids, created) => assignProjects(agent.id, ids, created)} onClose={() => setAssigning(null)} /> : null
      })()}

      {bellOpen && (
        <NotificationPanel
          feed={feed}
          agents={agents}
          onClose={closeBell}
          onOpen={(note) => {
            setBellOpen(false)
            const t = note.link?.thread && all.flatMap((x) => x.threads).find((x) => x.id === note.link!.thread)
            if (t) return select(t)
            /* A project opens on the page of the first agent that works in it. */
            const projectId = note.link?.project
            const agent = projectId && all.find((x) => x.projects?.includes(projectId))
            if (agent && projectId) {
              setPage({ agentId: agent.id, projectId })
              setHome(false)
            }
          }}
          onSettings={() => {
            setBellOpen(false)
            openSettings('general')
          }}
          onSetup={() => {
            setBellOpen(false)
            resumeSetup()
          }}
        />
      )}

      {searchOpen && (
        <SearchModal
          buddy={listed(buddy)}
          agents={agents.map(listed)}
          projects={projects}
          onOpenThread={(t) => {
            setSearchOpen(false)
            select(t)
          }}
          onOpenProject={(id) => {
            setSearchOpen(false)
            openProjectPage(id)
          }}
          onClose={() => setSearchOpen(false)}
        />
      )}

    </div>
  )
}

/** The agent Buddy has just made, ready to open. */
function OpenAgent({ agent, onOpen }: { agent?: ChatAgent; onOpen: (agent: ChatAgent) => void }) {
  if (!agent) return null
  return (
    <div className="flex max-w-[420px] items-center gap-[12px] rounded-[var(--radius-card)] border border-solid border-rule bg-surface px-[14px] py-[12px]">
      <img src={agent.avatar} alt="" width={36} height={36} className="size-[36px] shrink-0 rounded-[var(--radius-pill)] object-cover" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm/[var(--leading-snug)] font-medium text-grey-950">{agent.name}</p>
        <p className="truncate text-xs/[var(--leading-snug)] text-grey-500">{agent.about}</p>
      </div>
      <button type="button" onClick={() => onOpen(agent)} className={`h-[34px] shrink-0 cursor-pointer rounded-[var(--radius-pill)] bg-grey-950 px-[16px] text-sm font-medium text-white transition-colors hover:bg-grey-800 ${ring}`}>
        Open
      </button>
    </div>
  )
}

function EmptyChat({ agent, project }: { agent: ChatAgent; project?: Project }) {
  return (
    <div className="flex flex-col items-center gap-[12px] pt-[12vh] text-center">
      {agent.avatar ? <img src={agent.avatar} alt="" width={48} height={48} className="size-[48px] rounded-[var(--radius-pill)]" /> : <BuddyFace size="md" />}
      <p className="text-base/[var(--leading-snug)] font-medium text-grey-950">Nothing here yet</p>
      <p className="max-w-[36ch] text-sm/[var(--leading-relaxed)] text-grey-600">Write to {agent.name.split(' - ')[0]} below to start this chat.</p>
      {/* A project carries context: say what this chat starts with. */}
      {project && (project.brief || project.files) && (
        <div className="mt-[8px] flex max-w-[420px] items-start gap-[10px] rounded-[var(--radius-card)] border border-solid border-rule bg-surface px-[14px] py-[12px] text-left">
          <FolderOpenDot size={18} strokeWidth={1.6} aria-hidden className="mt-[1px] shrink-0 text-grey-600" />
          <div className="min-w-0">
            <p className="text-sm font-medium text-grey-950">Working in {project.name}</p>
            <p className="mt-[2px] text-xs/[var(--leading-relaxed)] text-grey-600">
              {agent.name.split(' - ')[0]} already has the project brief{project.files ? ` and ${project.files} ${project.files === 1 ? 'file' : 'files'}` : ''}, so you don’t need to explain it again.
              {project.brief && <span className="mt-[4px] block text-grey-500">“{project.brief}”</span>}
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
