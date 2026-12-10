import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { ArrowLeft, Blocks, Check, ChevronDown, FileUp, LayoutDashboard, LayoutGrid, List, ListFilter, PanelRightClose, PanelRightOpen, Plus } from 'lucide-react'
import { MenuButton, ring } from '../chat/Menu'
import { AgentMessage, UserMessage } from '../chat/ChatMessage'
import { ChatComposer } from '../chat/ChatComposer'
import { WorkingLine } from '../chat/WorkingLine'
import { PillTabs } from '../ui/PillTabs'
import { SearchToggle, toolButton as tool } from '../ui/SearchToggle'
import { BuddyFace } from '../buddy'
import { DashboardView, Thumbnail } from './DashboardView'
import {
  BUILD_MS,
  BUILD_STEPS,
  TEMPLATES,
  TOPICS,
  draft,
  firstWords,
  fromTemplate,
  revise,
  type BuildMessage,
  type Dashboard,
  type DashboardTopic,
  type SavedDashboard,
  type Template,
} from '../../lib/dashboards'

const STROKE = 1.6
const primary = `flex h-[36px] shrink-0 cursor-pointer items-center gap-[6px] rounded-[var(--radius-control)] bg-grey-950 pr-[14px] pl-[10px] text-sm font-medium text-white transition-colors hover:bg-grey-800 ${ring}`

/**
 * Dashboards, from More. Like Claude's artifacts: a home with templates and the
 * dashboards you kept, and a builder where you describe one to Buddy on the
 * left and watch it take shape on the right. Each answer is a new version, and
 * any version can be opened again from the chat.
 */
export function DashboardsPage({
  saved,
  onSave,
  models,
  menu,
  onBuilding,
}: {
  saved: SavedDashboard[]
  onSave: (d: SavedDashboard) => void
  models: string[]
  /** The button that opens the chat list, for the builder's own bar. */
  menu?: ReactNode
  /** The builder takes the whole column, so the page around it drops its header. */
  onBuilding?: (on: boolean) => void
}) {
  /** The dashboard being made or changed; none on the home. */
  const [open, setOpen] = useState<{ saved?: SavedDashboard; template?: Template } | null>(null)
  const building = !!open
  useEffect(() => {
    onBuilding?.(building)
  }, [building, onBuilding])
  useEffect(() => () => onBuilding?.(false), [onBuilding])
  if (open)
    return (
      <Builder
        key={open.saved?.id ?? open.template?.id ?? 'new'}
        start={open.saved}
        template={open.template}
        models={models}
        menu={menu}
        onBack={() => setOpen(null)}
        onSave={onSave}
      />
    )
  return <Home saved={saved} onStart={() => setOpen({})} onTemplate={(t) => setOpen({ template: t })} onOpen={(s) => setOpen({ saved: s })} />
}

/**
 * The home, like Claude's scheduled tasks: All, Templates and Yours. With none
 * of your own yet, the page opens on an invitation to create one, with the
 * templates under it. Once you have one, Create dashboard moves up beside the tabs.
 */
function Home({ saved, onStart, onTemplate, onOpen }: { saved: SavedDashboard[]; onStart: () => void; onTemplate: (t: Template) => void; onOpen: (s: SavedDashboard) => void }) {
  const [tab, setTab] = useState<'all' | 'templates' | 'yours'>('all')
  const [topic, setTopic] = useState<DashboardTopic | 'all'>('all')
  const [view, setView] = useState<'grid' | 'list'>('grid')
  const [query, setQuery] = useState('')

  const has = saved.length > 0
  const q = query.trim().toLowerCase()
  const matches = (d: Dashboard) => !q || `${d.title} ${d.about}`.toLowerCase().includes(q)
  const shownTemplates = TEMPLATES.filter((t) => (topic === 'all' || t.topic === topic) && matches(t))
  const shownSaved = saved.filter((s) => matches(s.versions[s.versions.length - 1]))
  /* Your own dashboards have no topic, so the filter is for templates. */
  const filterable = tab !== 'yours'

  const items = (list: { key: string; dashboard: Dashboard; label: string; onClick: () => void }[]) =>
    view === 'grid' ? (
      <ul className="grid grid-cols-1 gap-[20px] @xl/main:grid-cols-2 @4xl/main:grid-cols-3">
        {list.map((i) => (
          <li key={i.key}>
            <Tile dashboard={i.dashboard} label={i.label} onClick={i.onClick} />
          </li>
        ))}
      </ul>
    ) : (
      <ul className="flex flex-col">
        {list.map((i) => (
          <li key={i.key} className="border-b border-solid border-rule last:border-b-0">
            <Row dashboard={i.dashboard} label={i.label} onClick={i.onClick} />
          </li>
        ))}
      </ul>
    )
  const templates = shownTemplates.length ? (
    items(shownTemplates.map((t) => ({ key: t.id, dashboard: t, label: t.topic, onClick: () => onTemplate(t) })))
  ) : (
    <Nothing>{q ? `No templates match “${query.trim()}”.` : 'No templates for this topic.'}</Nothing>
  )
  const yours = shownSaved.length ? (
    items(shownSaved.map((s) => ({ key: s.id, dashboard: s.versions[s.versions.length - 1], label: `Edited ${s.updated.toLowerCase()}`, onClick: () => onOpen(s) })))
  ) : (
    <Nothing>{`None of your dashboards match “${query.trim()}”.`}</Nothing>
  )
  /* Nothing of your own yet: the way to make the first one. */
  const empty = (
    <div className="flex flex-col items-center gap-[16px] py-[48px] text-center">
      <EmptyArt />
      <p className="text-sm text-grey-600">No dashboards yet.</p>
      <button type="button" onClick={onStart} className={primary}>
        <Plus size={16} strokeWidth={1.8} aria-hidden />
        Create dashboard
      </button>
    </div>
  )
  const heading = (text: string) => <h2 className="mb-[16px] text-sm font-medium text-grey-950">{text}</h2>

  return (
    <div className="min-h-0 flex-1 overflow-y-auto [scrollbar-gutter:stable] [scrollbar-width:thin]">
      <div className="mx-auto flex w-full max-w-[1040px] flex-col px-[16px] pt-[8px] pb-[48px] @xl/main:px-[24px] @xl/main:pt-[16px]">
        <h1 className="text-[length:var(--text-title)]/[var(--leading-snug)] font-medium text-grey-950">Dashboards</h1>

        <div className="mt-[16px] flex min-h-[40px] flex-wrap items-center justify-between gap-x-[12px] gap-y-[8px]">
          <PillTabs
            label="Show"
            idPrefix="dash"
            panelId="dash-panel"
            value={tab}
            onChange={setTab}
            tabs={[
              { id: 'all', label: 'All' },
              { id: 'templates', label: 'Templates' },
              { id: 'yours', label: 'Yours', ...(has ? { count: saved.length } : {}) },
            ]}
          />
          <div className="ml-auto flex min-w-0 items-center gap-[4px]">
            {/* Search opens into a field, as in Claude, and closes again with its cross or Escape. */}
            <SearchToggle label="Search dashboards" placeholder="Search dashboards…" query={query} onQuery={setQuery} />
            {filterable && (
              <MenuButton
                label={topic === 'all' ? 'Filter templates by topic' : `Filter templates by topic: ${topic}`}
                title="Filter"
                buttonClass={`${tool} ${topic === 'all' ? '' : 'bg-grey-50 text-grey-950'}`}
                menuClass="top-[calc(100%+6px)] right-0 min-w-[180px]"
                items={[
                  { label: 'All topics', selected: topic === 'all', onSelect: () => setTopic('all') },
                  ...TOPICS.map((t) => ({ label: t, selected: topic === t, onSelect: () => setTopic(t) })),
                ]}
              >
                <ListFilter size={18} strokeWidth={STROKE} aria-hidden />
                {topic !== 'all' && <span aria-hidden className="absolute top-[7px] right-[7px] size-[6px] rounded-[var(--radius-pill)] bg-grey-950" />}
              </MenuButton>
            )}
            {/* One button that shows the other way of looking. */}
            <button
              type="button"
              onClick={() => setView((v) => (v === 'grid' ? 'list' : 'grid'))}
              aria-label={view === 'grid' ? 'Show as a list' : 'Show as a grid'}
              title={view === 'grid' ? 'List view' : 'Grid view'}
              className={tool}
            >
              {view === 'grid' ? <List size={18} strokeWidth={STROKE} aria-hidden /> : <LayoutGrid size={18} strokeWidth={STROKE} aria-hidden />}
            </button>
            {/* Once you have one of your own, making the next one lives up here. */}
            {has && (
              <button type="button" onClick={onStart} className={`${primary} ml-[8px]`}>
                <Plus size={16} strokeWidth={1.8} aria-hidden />
                Create dashboard
              </button>
            )}
          </div>
        </div>

        <div id="dash-panel" role="tabpanel" aria-labelledby={`dash-${tab}`} className="mt-[24px]">
          {tab === 'all' && (
            <>
              {has ? (
                <section>
                  {heading('Yours')}
                  {yours}
                </section>
              ) : (
                !q && empty
              )}
              <section className={has || !q ? `border-t border-dashed border-rule-strong pt-[32px] ${has ? 'mt-[40px]' : 'mt-[8px]'}` : ''}>
                {heading(topic === 'all' ? 'Templates' : `${topic} templates`)}
                {templates}
              </section>
            </>
          )}
          {tab === 'templates' && templates}
          {tab === 'yours' && (has ? yours : empty)}
        </div>
      </div>
    </div>
  )
}

/**
 * The empty state's picture: a small dashboard window, a number, a trend and a
 * row of bars, drawn in the greys so it reads as "nothing here yet" rather than
 * as data. Like the stopwatch on Claude's empty scheduled tasks.
 */
function EmptyArt() {
  return (
    <svg width="104" height="84" viewBox="0 0 104 84" fill="none" aria-hidden className="text-grey-400">
      {/* The window, with its bar of three dots. */}
      <rect x="2" y="2" width="100" height="80" rx="12" className="fill-surface" stroke="currentColor" strokeWidth="2.5" />
      <path d="M2 18h100" stroke="currentColor" strokeWidth="2.5" />
      <circle cx="12" cy="10" r="2" fill="currentColor" />
      <circle cx="19" cy="10" r="2" fill="currentColor" />
      <circle cx="26" cy="10" r="2" fill="currentColor" />
      {/* A number. */}
      <rect x="11" y="27" width="34" height="20" rx="5" className="fill-grey-50" stroke="currentColor" strokeWidth="2" />
      <path d="M17 34h12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="text-grey-200" />
      <path d="M17 40h20" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      {/* A trend. */}
      <path d="M53 44l7-6 6 3 8-9 6 4 8-9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="88" cy="27" r="3" className="fill-surface" stroke="currentColor" strokeWidth="2" />
      {/* A row of bars on a baseline. */}
      <path d="M11 73h82" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="text-grey-200" />
      {[10, 16, 12, 20, 14, 18, 8].map((h, i) => (
        <rect key={i} x={13 + i * 11.5} y={70 - h} width="7" height={h} rx="2" className={i === 3 ? 'fill-grey-400' : 'fill-grey-200'} />
      ))}
    </svg>
  )
}

/** When a search or a topic leaves nothing to show. */
function Nothing({ children }: { children: ReactNode }) {
  return <p className="py-[32px] text-center text-sm text-grey-600">{children}</p>
}

/** A dashboard in the list view: a mark, its name and one line, and when or what it is. */
function Row({ dashboard, label, onClick }: { dashboard: Dashboard; label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={`flex w-full min-w-0 cursor-pointer items-center gap-[14px] rounded-[var(--radius-control)] px-[8px] py-[14px] text-left transition-colors hover:bg-grey-50 ${ring}`}>
      <span className="flex size-[40px] shrink-0 items-center justify-center rounded-[var(--radius-control)] bg-surface-sunk text-grey-800">
        <LayoutDashboard size={20} strokeWidth={STROKE} aria-hidden />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-[2px]">
        <span className="truncate text-sm font-medium text-grey-950">{dashboard.title}</span>
        <span className="truncate text-sm text-grey-600">{dashboard.about}</span>
      </span>
      <span className="hidden shrink-0 text-xs text-grey-500 @lg/main:block">{label}</span>
    </button>
  )
}

/** A dashboard as a card: a picture of it, then its name and one line about it. */
function Tile({ dashboard, label, onClick }: { dashboard: Dashboard; label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={`group flex w-full min-w-0 cursor-pointer flex-col overflow-hidden rounded-[var(--radius-field)] border border-solid border-rule bg-surface text-left transition-[border-color,box-shadow] hover:border-rule-strong hover:shadow-[var(--shadow-lifted)] ${ring}`}>
      <span className="block w-full border-b border-solid border-rule">
        <Thumbnail dashboard={dashboard} />
      </span>
      <span className="flex w-full min-w-0 flex-col gap-[4px] p-[16px]">
        <span className="flex min-w-0 items-center justify-between gap-[8px]">
          <span className="truncate text-sm font-medium text-grey-950">{dashboard.title}</span>
          <span className="shrink-0 text-xs text-grey-500">{label}</span>
        </span>
        <span className="line-clamp-2 text-sm/[var(--leading-relaxed)] text-grey-600">{dashboard.about}</span>
      </span>
    </button>
  )
}

/**
 * Making one: the chat with Buddy on the left, the dashboard on the right. Until
 * the first version exists, the chat asks where the numbers come from and the
 * preview waits for it.
 */
function Builder({ start, template, models, menu, onBack, onSave }: { start?: SavedDashboard; template?: Template; models: string[]; menu?: ReactNode; onBack: () => void; onSave: (d: SavedDashboard) => void }) {
  const [id] = useState(() => start?.id ?? `saved-${Date.now().toString(36)}`)
  const [versions, setVersions] = useState<Dashboard[]>(start?.versions ?? [])
  const [messages, setMessages] = useState<BuildMessage[]>(() => (template ? [{ id: 'ask', from: 'you', text: [`Use the ${template.title} template`] }] : (start?.messages ?? [])))
  const [shown, setShown] = useState(start ? start.versions.length - 1 : 0)
  /* A template opens already being set up, as if you had asked for it. */
  const [building, setBuilding] = useState(!!template)
  const latest = useRef(versions)
  latest.current = versions
  const [preview, setPreview] = useState(true)
  /** Below the split's width, the chat and the dashboard take turns. */
  const [narrowView, setNarrowView] = useState<'chat' | 'preview'>('chat')
  /** The version you last kept; changes after it are not kept until you save again. */
  const [keptAt, setKeptAt] = useState(start ? start.versions.length - 1 : -1)
  const timers = useRef<number[]>([])
  const scroller = useRef<HTMLDivElement>(null)
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: 'smooth' })
  }, [messages.length, building])

  const say = (m: Omit<BuildMessage, 'id'>) => setMessages((ms) => [...ms, { ...m, id: `${Date.now()}-${ms.length}` }])

  /** Adds what Buddy made as the next version, with what it says about it. */
  const land = ({ next, said }: { next: Dashboard; said: string[] }) => {
    const n = latest.current.length
    setVersions([...latest.current, next])
    say({ from: 'buddy', text: said, version: n })
    setShown(n)
    setBuilding(false)
    setPreview(true)
  }
  /** Buddy answers after a moment, with the next version. */
  const answer = (make: () => { next: Dashboard; said: string[] }) => {
    setBuilding(true)
    timers.current.push(window.setTimeout(() => land(make()), BUILD_MS))
  }
  const stop = () => {
    timers.current.forEach(clearTimeout)
    timers.current = []
    setBuilding(false)
    say({ from: 'buddy', text: ['Stopped. Tell me what you’d like instead.'] })
  }

  const send = (text: string) => {
    if (building) return
    say({ from: 'you', text: [text] })
    const current = versions[shown]
    answer(() => {
      if (!current) {
        const next = draft(text)
        return { next, said: firstWords(next) }
      }
      return revise(current, text)
    })
  }

  useEffect(() => {
    if (!template) return
    const t = window.setTimeout(() => {
      const next = fromTemplate(template)
      land({ next, said: firstWords(next, true) })
    }, BUILD_MS)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [template])

  const current = versions[shown]
  const title = versions[versions.length - 1]?.title ?? 'New dashboard'
  const kept = keptAt === versions.length - 1 && versions.length > 0
  const save = () => {
    onSave({ id, versions, messages, updated: 'Just now' })
    setKeptAt(versions.length - 1)
  }
  const youColor = { '--color-you': 'var(--color-buddy-send)' } as CSSProperties
  /* The preview is there from the start: before the first version it asks where the numbers come from. */
  const split = preview
  const [look, setLook] = useState<(typeof LOOKS)[number]>(LOOKS[0])

  const composer = (
    <ChatComposer recipient="Buddy" placeholder={versions.length ? 'Ask for a change…' : 'Describe your dashboard…'} models={models} projects={[]} showProject={false} onSend={send} busy={building} onStop={stop} />
  )

  /* Like an artifact in Claude: the chat keeps the bar at the top of its column, and the
     dashboard runs the full height beside it, from the very top. Below the split's
     width the bar spans both, and the two take turns under it. */
  return (
    <div className="@container/build flex min-h-0 flex-1 flex-col">
      <div className={`grid min-h-0 flex-1 grid-cols-1 grid-rows-[auto_minmax(0,1fr)] ${split ? '@4xl/build:grid-cols-[420px_minmax(0,1fr)]' : ''}`}>
        <BackBar menu={menu} onBack={onBack} className="col-start-1 row-start-1">
          {/* Below the split's width the two sides take turns, so say which is showing. */}
          {split && (
            <div className="flex @4xl/build:hidden">
              <PillTabs label="Show" idPrefix="build" value={narrowView} onChange={setNarrowView} tabs={[{ id: 'chat', label: 'Chat' }, { id: 'preview', label: 'Dashboard' }]} />
            </div>
          )}
          {!split && (
            <button type="button" onClick={() => setPreview(true)} aria-label="Open the preview" title="Open the preview" className={`hidden size-[34px] shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-card)] border-[0.25px] border-solid border-grey-200 bg-surface text-grey-950 transition-colors hover:bg-grey-50 @4xl/build:flex ${ring}`}>
              <PanelRightOpen size={18} strokeWidth={STROKE} aria-hidden />
            </button>
          )}
        </BackBar>

        {/* The chat. */}
        <section aria-label="Chat with Buddy" style={youColor} className={`col-start-1 row-start-2 min-h-0 flex-col ${split && narrowView !== 'chat' ? 'hidden @4xl/build:flex' : 'flex'}`}>
          <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto [scrollbar-width:thin]">
            <div className={`mx-auto flex w-full flex-col gap-[20px] px-[16px] pt-[8px] pb-[24px] ${split ? '' : 'max-w-[760px]'} ${messages.length ? '' : 'min-h-full justify-center'}`}>
              {/* Nothing asked yet: where the numbers come from. */}
              {!messages.length && <SourcePicker busy={building} look={look} onLook={setLook} onSource={send} />}
              {messages.map((m) =>
                m.from === 'you' ? (
                  <UserMessage key={m.id} text={m.text.join('\n')} />
                ) : (
                  <AgentMessage
                    key={m.id}
                    name="Buddy"
                    below={
                      m.version !== undefined && versions[m.version] ? (
                        <VersionCard
                          dashboard={versions[m.version]}
                          version={m.version}
                          on={split && shown === m.version}
                          onOpen={() => {
                            setShown(m.version!)
                            setPreview(true)
                            setNarrowView('preview')
                          }}
                        />
                      ) : undefined
                    }
                  >
                    {m.text.map((p, i) => (
                      <p key={i} className={i ? 'mt-[6px]' : ''}>
                        {p}
                      </p>
                    ))}
                  </AgentMessage>
                ),
              )}
              {building && (
                <div className="flex items-center gap-[10px] text-sm" role="status">
                  <BuddyFace size={22} mood="thinking" />
                  <WorkingLine steps={BUILD_STEPS} />
                </div>
              )}
            </div>
          </div>
          <div className={`mx-auto w-full shrink-0 px-[16px] pb-[16px] ${split ? '' : 'max-w-[760px]'}`}>{composer}</div>
        </section>

        {/* The dashboard, from the top of the window to the bottom. */}
        {split && (
          <section
            aria-label="Dashboard preview"
            className={`col-start-1 row-start-2 min-h-0 min-w-0 flex-col border-solid border-rule bg-surface-sunk @4xl/build:col-start-2 @4xl/build:row-span-2 @4xl/build:row-start-1 @4xl/build:flex @4xl/build:border-l ${narrowView === 'preview' ? 'flex' : 'hidden'}`}
          >
            <div className="flex h-[56px] shrink-0 items-center gap-[10px] border-b border-solid border-rule bg-surface px-[16px] @4xl/build:h-[72px] @4xl/build:px-[20px]">
              <LayoutDashboard size={18} strokeWidth={STROKE} aria-hidden className="shrink-0 text-grey-600" />
              <span className="min-w-0 truncate text-sm font-medium text-grey-950">{current?.title ?? 'Untitled dashboard'}</span>
              {current && (
                <span className="figures shrink-0 rounded-[var(--radius-pill)] bg-grey-100 px-[8px] py-[2px] text-xs text-grey-600">
                  Version {shown + 1}
                  {versions.length > 1 ? ` of ${versions.length}` : ''}
                </span>
              )}
              <span className="flex-1" />
              {current && <button type="button" onClick={save} disabled={kept} className={`flex h-[32px] shrink-0 cursor-pointer items-center gap-[6px] rounded-[var(--radius-control)] px-[12px] text-sm font-medium transition-colors disabled:cursor-default ${kept ? 'bg-grey-100 text-grey-600' : 'bg-grey-950 text-white hover:bg-grey-800'} ${ring}`}>
                {kept && <Check size={14} strokeWidth={2} aria-hidden />}
                {kept ? 'Saved' : 'Save dashboard'}
              </button>}
              <button type="button" onClick={() => setPreview(false)} aria-label="Close the preview" title="Close the preview" className={`hidden size-[32px] shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-xs)] text-grey-600 transition-colors hover:bg-grey-50 hover:text-grey-950 @4xl/build:flex ${ring}`}>
                <PanelRightClose size={18} strokeWidth={STROKE} aria-hidden />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-[16px] [scrollbar-width:thin] @2xl/build:p-[24px] @6xl/build:p-[32px]">
              <div className={`transition-opacity duration-300 ${building ? 'opacity-50' : ''}`}>
                {current ? (
                  <DashboardView dashboard={current} />
                ) : (
                  <div className="flex min-h-[min(560px,70vh)] flex-col items-center justify-center gap-[12px] text-center">
                    <LayoutDashboard size={28} strokeWidth={STROKE} aria-hidden className="text-grey-400" />
                    <p className="max-w-[280px] text-sm text-grey-600">Your dashboard shows here once Buddy builds it.</p>
                  </div>
                )}
              </div>
            </div>
          </section>
        )}
      </div>
      <span className="sr-only" aria-live="polite">
        {building ? 'Buddy is building the dashboard' : `${title}, version ${versions.length}`}
      </span>
    </div>
  )
}

/** How a new dashboard can look. Only the choice for now; the looks themselves come later. */
const LOOKS = ['Klax default', 'Compact', 'High contrast'] as const
const CONNECTORS = ['Google Sheets', 'HubSpot', 'Salesforce', 'Stripe', 'Notion']

/**
 * The empty preview, before the first version: where the numbers come from.
 * A connector keeps them up to date; a file is a one-off. Either one tells
 * Buddy, who builds the first version from it.
 */
function SourcePicker({ busy, look, onLook, onSource }: { busy: boolean; look: (typeof LOOKS)[number]; onLook: (l: (typeof LOOKS)[number]) => void; onSource: (text: string) => void }) {
  const file = useRef<HTMLInputElement>(null)
  const option = `flex w-full cursor-pointer items-center gap-[14px] rounded-[var(--radius-field)] border border-solid border-rule bg-surface p-[14px] text-left transition-colors hover:border-rule-strong disabled:cursor-default disabled:opacity-60`
  const glyph = 'flex size-[40px] shrink-0 items-center justify-center rounded-[var(--radius-control)] bg-surface-sunk text-grey-800'
  const words = (title: string, about: string) => (
    <span className="flex min-w-0 flex-col gap-[2px]">
      <span className="text-sm font-medium text-grey-950">{title}</span>
      <span className="text-sm text-grey-600">{about}</span>
    </span>
  )
  return (
    <div className="mx-auto flex min-h-[min(560px,70vh)] w-full max-w-[440px] flex-col items-center justify-center gap-[24px] py-[24px]">
      <EmptyArt />
      <h2 className="text-center text-[length:var(--text-title)]/[var(--leading-snug)] font-medium text-grey-950">Where do your numbers come from?</h2>
      <div className="flex w-full flex-col gap-[10px]">
        {busy ? (
          <button type="button" disabled className={option}>
            <span className={glyph}><Blocks size={20} strokeWidth={STROKE} aria-hidden /></span>
            {words('Use a connector', 'Numbers stay up to date')}
          </button>
        ) : (
          <MenuButton
            label="Use a connector"
            title="Use a connector"
            buttonClass={option}
            menuClass="top-[calc(100%+6px)] left-0 w-full"
            items={CONNECTORS.map((c) => ({ label: c, onSelect: () => onSource(`Connect ${c} for the numbers`) }))}
          >
            <span className={glyph}><Blocks size={20} strokeWidth={STROKE} aria-hidden /></span>
            {words('Use a connector', 'Numbers stay up to date')}
          </MenuButton>
        )}
        <button type="button" disabled={busy} onClick={() => file.current?.click()} className={`${option} ${ring}`}>
          <span className={glyph}><FileUp size={20} strokeWidth={STROKE} aria-hidden /></span>
          {words('Import a file', 'CSV, Excel, or JSON')}
        </button>
        <input
          ref={file}
          type="file"
          accept=".csv,.xls,.xlsx,.json"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0]
            e.target.value = ''
            if (f) onSource(`Use ${f.name} for the numbers`)
          }}
        />
      </div>
      <MenuButton
        label={`Design system: ${look}`}
        title="Choose design system"
        buttonClass="flex h-[36px] cursor-pointer items-center gap-[6px] rounded-[var(--radius-control)] bg-grey-100 pr-[10px] pl-[14px] text-sm text-grey-800 transition-colors hover:bg-grey-200 hover:text-grey-950"
        menuClass="top-[calc(100%+6px)] left-1/2 min-w-[200px] -translate-x-1/2"
        items={LOOKS.map((l) => ({ label: l, selected: l === look, onSelect: () => onLook(l) }))}
      >
        {look === LOOKS[0] ? 'Choose design system…' : look}
        <ChevronDown size={16} strokeWidth={STROKE} aria-hidden />
      </MenuButton>
    </div>
  )
}

/**
 * The builder's own top bar, in place of the page header: the chat list button
 * (when the list is closed), the way back, and on the right what the page needs.
 * As tall as the header it replaces, so the preview's bar lines up with it.
 */
function BackBar({ menu, onBack, className = '', children }: { menu?: ReactNode; onBack: () => void; className?: string; children?: ReactNode }) {
  return (
    <div className={`flex h-[60px] shrink-0 items-center justify-between gap-[12px] px-[16px] sm:h-[72px] ${className}`}>
      <div className="-ml-[8px] flex min-w-0 items-center gap-[4px]">
        {menu}
        <button type="button" onClick={onBack} className={`flex h-[34px] min-w-0 cursor-pointer items-center gap-[6px] rounded-[var(--radius-xs)] px-[8px] text-sm text-grey-600 transition-colors hover:bg-grey-50 hover:text-grey-950 ${ring}`}>
          <ArrowLeft size={16} strokeWidth={STROKE} aria-hidden className="shrink-0" />
          <span className="truncate">All dashboards</span>
        </button>
      </div>
      {children}
    </div>
  )
}

/** What one answer made, in the chat: opens that version on the right. Like an artifact's card in Claude. */
function VersionCard({ dashboard, version, on, onOpen }: { dashboard: Dashboard; version: number; on: boolean; onOpen: () => void }) {
  return (
    <button type="button" onClick={onOpen} aria-pressed={on} className={`flex w-full max-w-[340px] min-w-0 cursor-pointer items-center gap-[12px] rounded-[var(--radius-field)] border border-solid bg-surface p-[10px] text-left transition-colors ${on ? 'border-grey-400' : 'border-rule hover:border-rule-strong'} ${ring}`}>
      <span className="flex size-[40px] shrink-0 items-center justify-center rounded-[var(--radius-control)] bg-surface-sunk text-grey-800">
        <LayoutDashboard size={20} strokeWidth={STROKE} aria-hidden />
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-sm font-medium text-grey-950">{dashboard.title}</span>
        <span className="text-xs text-grey-500">Dashboard · Version {version + 1}</span>
      </span>
    </button>
  )
}
