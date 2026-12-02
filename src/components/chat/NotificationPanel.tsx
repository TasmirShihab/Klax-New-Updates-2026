import { useEffect, useRef, useState } from 'react'
import { AlertCircle, Check, ChevronRight, CircleHelp, Ellipsis, FileCheck, FolderOpenDot, Gift, MessageCircle, Repeat, Settings, ShieldCheck, Sparkles, UserPlus, X, Zap } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { BuddyFace } from '../buddy'
import { PillTabs } from '../ui/PillTabs'
import { MenuButton, ring } from './Menu'
import { HIDDEN_KINDS, NOTES, PREVIEW, QUIET_KINDS, SETUP_STEPS, TAB_KINDS, TOPICS, topicOf, type Note, type NoteKind, type NoteTab } from '../../lib/notifications'
import type { ChatAgent } from '../../lib/agentChat'
import logo from '../../assets/img/logo-klax.svg'

const STROKE = 1.6

/** The gear beside "Mark all as read". Off for now: there is no notification settings page yet. */
const SHOW_SETTINGS = false

/**
 * The feed behind the bell. Lives in the page so the bell can show its badge
 * while the panel is closed.
 */
export function useNotifications(/** Onboarding questions answered so far. */ setupDone: number) {
  const [notes, setNotes] = useState<Note[]>(() => NOTES.filter((n) => !HIDDEN_KINDS.includes(n.kind)))
  const setupLeft = setupDone < SETUP_STEPS.length

  /** Waiting on the user: unresolved agent asks and failures, plus unfinished setup. */
  const urgent = notes.filter((n) => TAB_KINDS.needs.includes(n.kind) && !n.resolved).length + (setupLeft ? 1 : 0)
  /* Quiet kinds (background work that went fine) are listed but never light the bell. */
  const unread = notes.some((n) => n.unread && !QUIET_KINDS.includes(n.kind))

  return { notes, setNotes, setupDone, setupLeft, urgent, unread }
}

type Feed = ReturnType<typeof useNotifications>

const GROUPS: { id: Note['when']; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'yesterday', label: 'Yesterday' },
  { id: 'earlier', label: 'Earlier' },
]

/** The small mark on an avatar's corner that says what kind of event this is. */
const STATUS: Partial<Record<NoteKind, { icon: LucideIcon; tone: string; label: string }>> = {
  needs: { icon: CircleHelp, tone: 'bg-caution-tint text-caution', label: 'Needs you' },
  failed: { icon: AlertCircle, tone: 'bg-alert-tint text-alert', label: 'Failed' },
  finished: { icon: Check, tone: 'bg-success-tint text-success', label: 'Finished' },
  routine: { icon: Repeat, tone: 'bg-surface-sunk text-grey-800', label: 'Routine' },
  skill: { icon: Sparkles, tone: 'bg-brand-50 text-grey-950', label: 'New skill' },
  share: { icon: UserPlus, tone: 'bg-surface-sunk text-grey-800', label: 'Shared with you' },
  ready: { icon: FileCheck, tone: 'bg-success-tint text-success', label: 'Ready' },
  mention: { icon: MessageCircle, tone: 'bg-surface-sunk text-grey-800', label: 'Mention' },
  usage: { icon: Zap, tone: 'bg-caution-tint text-caution', label: 'Usage' },
  security: { icon: ShieldCheck, tone: 'bg-surface-sunk text-grey-800', label: 'Security' },
}

const EMPTY: Record<NoteTab, string> = {
  all: 'Nothing yet. Agent updates, files and usage alerts will show up here.',
  needs: 'You’re all caught up. Your agents will ask here when they need you.',
  agents: 'No agent updates yet. Finished tasks, routine runs and new skills will show up here.',
  data: 'Nothing processing. Uploads, knowledge base updates and app syncs will show up here.',
  klax: 'Nothing from Klax yet. Credit alerts, sign-ins and product news will show up here.',
}

/**
 * Notifications. Opens from the bell in the sidebar header and sits beside the
 * sidebar (Otter's placement); on phones it fills the screen. Cards follow
 * ElevenLabs' roomy feed: one card per event, product news with a banner.
 */
export function NotificationPanel({ feed, agents, onClose, onSettings, onOpen, onSetup }: { feed: Feed; /** Live agents, for their current names and avatars. */ agents: ChatAgent[]; onClose: () => void; onSettings: () => void; /** Opens what a note is about: its chat or its project. */ onOpen: (note: Note) => void; /** Picks onboarding up in Buddy's chat, at the first question still open. */ onSetup: () => void }) {
  const { setNotes, setupDone, setupLeft } = feed
  const notes = feed.notes.map((n) => {
    const agent = n.from.agentId && agents.find((a) => a.id === n.from.agentId)
    return agent ? { ...n, from: { ...n.from, name: agent.name.split(' - ')[0], avatar: agent.avatar } } : n
  })
  const [tab, setTab] = useState<NoteTab>('all')
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('[role=tab][aria-selected=true]')?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      // Capture phase, so the drawer behind doesn't close too.
      e.preventDefault()
      e.stopPropagation()
      onClose()
    }
    const onDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement
      if (!ref.current?.contains(target) && !target.closest('[data-bell]')) onClose()
    }
    document.addEventListener('keydown', onKey, true)
    document.addEventListener('pointerdown', onDown)
    return () => {
      document.removeEventListener('keydown', onKey, true)
      document.removeEventListener('pointerdown', onDown)
    }
  }, [onClose])

  const edit = (id: string, patch: Partial<Note>) => setNotes((list) => list.map((n) => (n.id === id ? { ...n, ...patch } : n)))
  const open = (n: Note) => {
    edit(n.id, { unread: false })
    if (n.link) onOpen(n)
  }
  const item = (n: Note) => <li key={n.id}>{n.kind === 'news' || n.kind === 'offer' ? <NewsCard note={n} edit={edit} /> : <NoteRow note={n} edit={edit} onOpen={() => open(n)} />}</li>
  /** Waiting on the user: lives in Needs you only, never in a topic tab as well. */
  const isWaiting = (n: Note) => TAB_KINDS.needs.includes(n.kind) && !n.resolved
  const waiting = notes.filter(isWaiting)
  const inTopic = (t: NoteTab) => notes.filter((n) => !isWaiting(n) && topicOf(n) === t)
  const shown = tab === 'all' ? notes : tab === 'needs' ? waiting : inTopic(tab)
  const needs = waiting.length + (setupLeft ? 1 : 0)
  const unreadIn = (t: NoteTab) => inTopic(t).filter((n) => n.unread).length || undefined
  const showSetup = setupLeft && (tab === 'all' || tab === 'needs')

  /** A link from the All overview into a tab, so people see where the click goes. */
  const seeAll = (t: NoteTab, label: string, total: number) => (
    <li>
      <button type="button" onClick={() => setTab(t)} className={`flex h-[36px] w-full cursor-pointer items-center justify-center gap-[4px] rounded-[var(--radius-control)] text-sm font-medium text-grey-950 transition-colors hover:bg-grey-50 ${ring}`}>
        See all <span className="figures">{total}</span> in {label}
        <ChevronRight size={14} strokeWidth={STROKE} aria-hidden />
      </button>
    </li>
  )

  return (
    <div
      ref={ref}
      role="dialog"
      aria-label="Notifications"
      className="menu-pop fixed inset-0 z-50 flex flex-col bg-surface md:inset-auto md:top-[12px] md:left-[292px] md:max-h-[calc(100dvh-24px)] md:w-[420px] md:rounded-[var(--radius-card)] md:border md:border-solid md:border-rule md:shadow-[var(--shadow-lifted)]"
    >
      <div className="flex shrink-0 items-center gap-[4px] px-[20px] pt-[16px] pb-[4px]">
        <h2 className="flex-1 text-base font-medium text-grey-950">Notifications</h2>
        <button
          type="button"
          onClick={() => setNotes((list) => list.map((n) => ({ ...n, unread: false })))}
          className={`h-[32px] cursor-pointer rounded-[var(--radius-xs)] px-[8px] text-sm text-grey-600 transition-colors hover:bg-grey-50 hover:text-grey-950 ${ring}`}
        >
          Mark all as read
        </button>
        {/* Notification settings are hidden until that page exists. */}
        {SHOW_SETTINGS && (
          <button type="button" onClick={onSettings} aria-label="Notification settings" title="Notification settings" className={`flex size-[32px] cursor-pointer items-center justify-center rounded-[var(--radius-xs)] text-grey-600 transition-colors hover:bg-grey-50 hover:text-grey-950 ${ring}`}>
          <Settings size={18} strokeWidth={STROKE} aria-hidden />
        </button>
        )}
        <button type="button" onClick={onClose} aria-label="Close notifications" title="Close" className={`flex size-[32px] cursor-pointer items-center justify-center rounded-[var(--radius-xs)] text-grey-600 transition-colors hover:bg-grey-50 hover:text-grey-950 md:hidden ${ring}`}>
          <X size={18} strokeWidth={STROKE} aria-hidden />
        </button>
      </div>

      <div className="shrink-0 border-b border-solid border-rule px-[16px] pt-[4px] pb-[10px]">
        <PillTabs
          label="Notification types"
          idPrefix="notes"
          value={tab}
          onChange={setTab}
          fill
          tabs={[
            { id: 'all', label: 'All' },
            { id: 'needs', label: 'Needs you', count: needs, urgent: true },
            ...TOPICS.filter((t) => t.tab).map((t) => ({ id: t.id, label: t.label, count: unreadIn(t.id) })),
          ]}
        />
      </div>

      <div role="tabpanel" aria-labelledby={`notes-${tab}`} className="min-h-0 flex-1 overflow-y-auto px-[12px] pt-[12px] pb-[16px] [scrollbar-width:thin]">
        {showSetup && <SetupCard done={setupDone} onContinue={onSetup} />}

        {tab === 'all' ? (
          <>
            {/* The overview: the latest few from each tab, each with a way into it. */}
            {waiting.length > 0 && (
              <Section label="Needs you" count={waiting.length} tone="urgent">
                {waiting.slice(0, PREVIEW).map(item)}
                {waiting.length > PREVIEW && seeAll('needs', 'Needs you', waiting.length)}
              </Section>
            )}
            {TOPICS.map((t) => {
              const items = inTopic(t.id)
              if (!items.length) return null
              return (
                <Section key={t.id} label={t.title} count={items.filter((n) => n.unread).length}>
                  {/* Files & data is background work: one summary row that leads to its tab. */}
                  {t.id === 'data' ? <Digest notes={items} onOpen={() => setTab('data')} /> : (t.tab ? items.slice(0, PREVIEW) : items).map(item)}
                  {t.tab && t.id !== 'data' && items.length > PREVIEW && seeAll(t.id, t.label, items.length)}
                </Section>
              )
            })}
          </>
        ) : (
          GROUPS.map((g) => {
            const items = shown.filter((n) => n.when === g.id)
            if (!items.length) return null
            return (
              <section key={g.id} aria-label={g.label} className="mt-[8px] first:mt-0">
                <h3 className="px-[8px] pt-[8px] pb-[6px] text-xs font-medium text-grey-500">{g.label}</h3>
                <ul className="flex flex-col gap-[4px]">{items.map(item)}</ul>
              </section>
            )
          })
        )}

        {!shown.length && !showSetup && <p className="px-[24px] py-[48px] text-center text-sm/[var(--leading-relaxed)] text-grey-500">{EMPTY[tab]}</p>}
        {shown.length > 0 && tab !== 'all' && <p className="pt-[16px] text-center text-xs text-grey-500">That’s everything from the last 30 days.</p>}
      </div>
    </div>
  )
}

/** Pinned while setup is unfinished, so a skipped onboarding is never lost. */
function SetupCard({ done, onContinue }: { done: number; onContinue: () => void }) {
  const total = SETUP_STEPS.length
  const next = SETUP_STEPS[done]
  return (
    <div className="mb-[8px] rounded-[var(--radius-card)] border border-solid border-rule bg-surface-sunk px-[14px] py-[12px]">
      <div className="flex items-center gap-[12px]">
        <BuddyFace size="sm" className="shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-grey-950">Finish setting up Klax!</p>
          <p className="truncate text-xs text-grey-500">
            <span className="figures">{done}</span> of <span className="figures">{total}</span> done{next && <> · Next: {next}</>}
          </p>
        </div>
        <button type="button" onClick={onContinue} className={`h-[32px] shrink-0 cursor-pointer rounded-[var(--radius-pill)] bg-grey-950 px-[14px] text-sm font-medium text-white transition-colors hover:bg-grey-800 ${ring}`}>
          Continue
        </button>
      </div>
      <div role="progressbar" aria-label="Setup progress" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done} className="mt-[10px] h-[4px] overflow-hidden rounded-[var(--radius-pill)] bg-grey-100">
        <div className="h-full rounded-[var(--radius-pill)] bg-grey-950 transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${(done / total) * 100}%` }} />
      </div>
    </div>
  )
}

function Sender({ from, kind }: { from: Note['from']; kind: NoteKind }) {
  const status = STATUS[kind]
  return (
    <span className="relative size-[36px] shrink-0 self-start">
      {from.avatar ? (
        <img src={from.avatar} alt="" width={36} height={36} className="size-[36px] rounded-[var(--radius-pill)] border border-solid border-rule bg-surface object-cover" />
      ) : from.klax ? (
        <span className="flex size-[36px] items-center justify-center rounded-[var(--radius-pill)] border border-solid border-rule bg-surface">
          <img src={logo} alt="" width={26} height={12} className="h-[12px] w-[26px]" />
        </span>
      ) : (
        <span className="flex size-[36px] items-center justify-center rounded-[var(--radius-pill)] bg-grey-50 text-xs font-medium text-grey-950">{from.initials}</span>
      )}
      {status && (
        <span title={status.label} className={`absolute -right-[4px] -bottom-[4px] flex size-[18px] items-center justify-center rounded-[var(--radius-pill)] border-2 border-solid border-surface ${status.tone}`}>
          <status.icon size={10} strokeWidth={2.2} aria-hidden />
        </span>
      )}
    </span>
  )
}

const pill = `h-[30px] cursor-pointer rounded-[var(--radius-pill)] px-[14px] text-sm font-medium transition-colors ${ring}`

/** One event: who, what, where and when, with its action inline when it is a quick one. */
function NoteRow({ note: n, edit, onOpen }: { note: Note; edit: (id: string, patch: Partial<Note>) => void; onOpen: () => void }) {
  const status = STATUS[n.kind]
  return (
    <div
      onClick={(e) => {
        /* The row opens its chat or project; its own buttons do their own thing. */
        if ((e.target as HTMLElement).closest('button')) return
        onOpen()
      }}
      className={`group/note relative flex gap-[12px] rounded-[var(--radius-control)] p-[12px] pr-[36px] transition-colors hover:bg-grey-50 ${n.link ? 'cursor-pointer' : ''} ${n.unread ? 'bg-surface' : ''}`}
    >
      <Sender from={n.from} kind={n.kind} />
      <div className="min-w-0 flex-1">
        <p className="text-sm/[var(--leading-snug)] text-grey-900">
          {!n.from.klax && <span className="font-medium text-grey-950">{n.from.name} </span>}
          <span className={n.from.klax ? 'font-medium text-grey-950' : ''}>{n.text}</span>
          {status && <span className="sr-only"> ({status.label})</span>}
        </p>
        {n.body && (
          <p className={`mt-[6px] text-sm/[var(--leading-relaxed)] text-grey-600 ${n.kind === 'mention' || (n.kind === 'needs' && !n.from.klax) ? 'border-l-2 border-solid border-grey-100 pl-[10px]' : ''}`}>{n.body}</p>
        )}
        <p className="mt-[4px] flex items-center gap-[6px] text-xs text-grey-500">
          {n.unread && <span aria-label="Unread" className="size-[8px] shrink-0 rounded-[var(--radius-pill)] bg-link" />}
          <span className="flex min-w-0 items-center gap-[4px]">
            {/* Project first: notes about the same goal read together. */}
            {n.project && (
              <>
                <FolderOpenDot size={11} strokeWidth={STROKE} aria-hidden className="shrink-0" />
                <span className="max-w-[150px] shrink-0 truncate">{n.project}</span>
                <span aria-hidden>·</span>
              </>
            )}
            {n.context && (
              <>
                <span className="min-w-0 truncate">{n.context}</span>
                <span aria-hidden>·</span>
              </>
            )}
            <span className="figures shrink-0">{n.time}</span>
          </span>
        </p>

        {n.resolved ? (
          <p className="mt-[10px] flex items-center gap-[6px] text-sm text-success">
            <Check size={14} strokeWidth={2} aria-hidden />
            {n.resolved}
          </p>
        ) : n.actions ? (
          <div className="mt-[10px] flex gap-[8px]">
            {n.actions.secondary && (
              <button type="button" onClick={() => edit(n.id, { resolved: n.actions!.secondaryDone, unread: false })} className={`${pill} border border-solid border-grey-200 bg-surface text-grey-950 hover:bg-grey-50`}>
                {n.actions.secondary}
              </button>
            )}
            <button type="button" onClick={() => edit(n.id, { resolved: n.actions!.primaryDone, unread: false })} className={`${pill} bg-grey-950 text-white hover:bg-grey-800`}>
              {n.actions.primary}
            </button>
          </div>
        ) : n.cta ? (
          <button type="button" onClick={() => edit(n.id, { unread: false })} className={`mt-[8px] cursor-pointer rounded-[var(--radius-xs)] text-sm font-medium text-grey-950 underline-offset-4 hover:underline ${ring}`}>
            {n.cta}
          </button>
        ) : null}
      </div>

      <NoteMenu note={n} edit={edit} />
    </div>
  )
}

function NoteMenu({ note: n, edit }: { note: Note; edit: (id: string, patch: Partial<Note>) => void }) {
  return (
    <div className="absolute top-[8px] right-[6px] opacity-0 group-focus-within/note:opacity-100 group-hover/note:opacity-100 [@media(hover:none)]:opacity-100" onClick={(e) => e.stopPropagation()}>
      <MenuButton
        label={`Options for ${n.from.name}: ${n.text}`}
        title="Options"
        buttonClass="flex size-[28px] cursor-pointer items-center justify-center rounded-[var(--radius-xs)] text-grey-600 transition-colors hover:bg-grey-100 hover:text-grey-950"
        menuClass="top-[calc(100%+4px)] right-0"
        items={[
          { label: n.unread ? 'Mark as read' : 'Mark as unread', onSelect: () => edit(n.id, { unread: !n.unread }) },
          ...(n.from.klax ? [] : [{ label: `Mute ${n.from.name}`, onSelect: () => {} }]),
          { label: 'Turn off this kind', onSelect: () => {} },
        ]}
      >
        <Ellipsis size={16} strokeWidth={STROKE} aria-hidden />
      </MenuButton>
    </div>
  )
}

/** Product news and offers: ElevenLabs-style cards with a banner. */
function NewsCard({ note: n, edit }: { note: Note; edit: (id: string, patch: Partial<Note>) => void }) {
  const news = n.kind === 'news'
  return (
    <div onClick={() => n.unread && edit(n.id, { unread: false })} className="group/note relative overflow-hidden rounded-[var(--radius-card)] border border-solid border-rule bg-surface transition-shadow hover:shadow-[var(--shadow-resting)]">
      <div className={`flex h-[112px] items-center justify-center ${news ? 'bg-brand-50' : 'bg-surface-sunk'}`}>
        {news ? <BuddyFace size="md" /> : <Gift size={40} strokeWidth={1.2} aria-hidden className="text-grey-800" />}
      </div>
      <div className="p-[16px]">
        <p className="flex items-center gap-[6px] text-xs text-grey-500">
          {news ? <Sparkles size={12} strokeWidth={STROKE} aria-hidden /> : <Gift size={12} strokeWidth={STROKE} aria-hidden />}
          {news ? 'What’s new' : 'Offer'} · <span className="figures">{n.time}</span>
        </p>
        <p className="mt-[6px] text-sm font-medium text-grey-950">{n.text}</p>
        {n.body && <p className="mt-[4px] text-sm/[var(--leading-relaxed)] text-grey-600">{n.body}</p>}
        {n.cta && (
          <button type="button" onClick={() => edit(n.id, { unread: false })} className={`mt-[12px] h-[32px] cursor-pointer rounded-[var(--radius-pill)] border border-solid border-grey-200 px-[14px] text-sm font-medium text-grey-950 transition-colors hover:bg-grey-50 ${ring}`}>
            {n.cta}
          </button>
        )}
      </div>
      {n.unread && <span aria-label="Unread" className="absolute top-[12px] right-[12px] size-[8px] rounded-[var(--radius-pill)] bg-link" />}
    </div>
  )
}

/** A titled group in the All tab. */
function Section({ label, count, tone, children }: { label: string; count: number; tone?: 'urgent'; children: React.ReactNode }) {
  return (
    <section aria-label={label} className="mt-[12px] first:mt-0">
      <h3 className="flex items-center gap-[6px] px-[8px] pt-[8px] pb-[6px] text-xs font-medium text-grey-500">
        {label}
        {count > 0 && (
          <span className={`figures rounded-[var(--radius-pill)] px-[6px] text-[10px]/[16px] ${tone === 'urgent' ? 'bg-grey-950 text-white' : 'bg-grey-100 text-grey-800'}`}>
            {count}
            <span className="sr-only">{tone === 'urgent' ? ' waiting' : ' unread'}</span>
          </span>
        )}
      </h3>
      <ul className="flex flex-col gap-[4px]">{children}</ul>
    </section>
  )
}

/**
 * Background work that went fine — files processed, knowledge added, apps
 * synced — as one row in the All overview. It leads to the Files & data tab.
 */
function Digest({ notes, onOpen }: { notes: Note[]; onOpen: () => void }) {
  const unread = notes.some((n) => n.unread)
  const summary = notes.map((n) => (n.project ? `${n.text} in ${n.project}` : n.text)).join(' · ')
  return (
    <li>
      <button type="button" onClick={onOpen} className={`flex w-full cursor-pointer items-start gap-[12px] rounded-[var(--radius-control)] p-[12px] text-left transition-colors hover:bg-grey-50 ${ring}`}>
        <span className="flex size-[36px] shrink-0 items-center justify-center rounded-[var(--radius-pill)] bg-success-tint text-success">
          <FileCheck size={18} strokeWidth={STROKE} aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm/[var(--leading-snug)] font-medium text-grey-950">
            <span className="figures">{notes.length}</span> background {notes.length === 1 ? 'update' : 'updates'} finished
          </span>
          <span className="mt-[2px] line-clamp-2 block text-xs/[var(--leading-snug)] text-grey-500">{summary}</span>
          {unread && <span aria-label="Unread" className="mt-[6px] block size-[8px] rounded-[var(--radius-pill)] bg-link" />}
        </span>
        <ChevronRight size={16} strokeWidth={STROKE} aria-hidden className="mt-[2px] shrink-0 text-grey-600" />
      </button>
    </li>
  )
}
