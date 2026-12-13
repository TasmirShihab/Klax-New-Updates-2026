import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { Ellipsis, Eye, Pencil, Plus, Repeat, Share, Sparkles, X } from 'lucide-react'
import { MenuButton, ring, useDismissable } from './Menu'
import { BuddyFace } from '../buddy'
import { PillTabs } from '../ui/PillTabs'
import { Switch } from '../settings/account/parts'
import { AgentEdit } from './AgentEdit'
import { AVATAR_COLORS, AVATAR_SHAPES, ORIGINALS, avatarSrc, type AvatarLook } from '../../lib/agentAvatars'
import { SKILL_LIBRARY, type ChatAgent, type Routine, type Skill } from '../../lib/agentChat'

const STROKE = 1.6

export type AgentTab = 'edit' | 'routine' | 'skills'
const TABS: { id: AgentTab; label: string }[] = [
  { id: 'edit', label: 'Edit' },
  { id: 'routine', label: 'Routine' },
  { id: 'skills', label: 'Skills' },
]

const field = 'w-full rounded-[var(--radius-control)] border border-solid border-rule bg-surface px-[12px] text-base text-grey-950 outline-none transition-colors placeholder:text-grey-500 focus:border-grey-400 sm:text-sm'
const smallPrimary = `h-[34px] cursor-pointer rounded-[var(--radius-pill)] bg-grey-950 px-[16px] text-sm font-medium text-white transition-colors hover:bg-grey-800 disabled:cursor-not-allowed disabled:bg-grey-200 disabled:text-grey-600 ${ring}`
const smallQuiet = `h-[34px] cursor-pointer rounded-[var(--radius-pill)] px-[14px] text-sm font-medium text-grey-900 transition-colors hover:bg-grey-100 ${ring}`
const roundIcon = `flex size-[34px] cursor-pointer items-center justify-center rounded-[var(--radius-card)] border-[0.25px] border-solid border-grey-200 bg-surface text-grey-950 transition-colors hover:bg-grey-50 hover:text-grey-950 ${ring}`
const rowIcon = 'flex size-[28px] cursor-pointer items-center justify-center rounded-[var(--radius-xs)] text-grey-600 transition-colors hover:bg-grey-100 hover:text-grey-950'

/**
 * An agent's side panel, opened from its name in the chat header. The avatar
 * opens a picker, the name edits in place, and three tabs hold the rest: Edit,
 * Routine and Skills. Every change applies at once, so there is nothing to
 * save. It is a column of the layout, like the sidebar: the page makes room
 * for it and the chat narrows, so it never covers the conversation.
 */
export function AgentPanel({ agent, models, onUpdate, onRun, onClose }: { agent: ChatAgent; models: string[]; onUpdate: (patch: Partial<ChatAgent>) => void; /** Starts a routine now, as its own chat. */ onRun: (routine: Routine) => void; onClose: () => void }) {
  const [tab, setTab] = useState<AgentTab>('edit')
  const ref = useRef<HTMLElement>(null)
  const ids = useId()

  useEffect(() => ref.current?.focus({ preventScroll: true }), [])

  /** Escape closes the panel, unless something inside it is open and takes Escape first. */
  function onKeyDown(e: KeyboardEvent) {
    if (e.key !== 'Escape' || ref.current?.querySelector('[aria-haspopup][aria-expanded="true"]')) return
    onClose()
  }

  return (
      <aside
        ref={ref}
        tabIndex={-1}
        aria-label={`${agent.name} settings`}
        onKeyDown={onKeyDown}
        className="relative flex h-full w-full flex-col border-l border-solid border-rule bg-canvas outline-none"
      >
        <div className="flex h-[60px] shrink-0 items-center justify-end gap-[10px] px-[16px] sm:h-[72px]">
          <button type="button" aria-label={`Share ${agent.name}`} title="Share" className={roundIcon}>
            <Share size={17} strokeWidth={STROKE} aria-hidden />
          </button>
          <button type="button" onClick={onClose} aria-label="Close panel" title="Close" className={roundIcon}>
            <X size={18} strokeWidth={STROKE} aria-hidden />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-[16px] pb-[24px] [scrollbar-width:thin]">
          <div className="flex flex-col items-center gap-[14px] pt-[8px]">
            {/* Buddy keeps its own face; every other agent's avatar can be changed. */}
            {!agent.avatar ? <BuddyFace size="md" className="my-[8px]" /> : <AvatarPicker agent={agent} onPick={(look) => onUpdate({ look, avatar: avatarSrc(look) })} />}
            <NameField key={agent.id} name={agent.name} onRename={(name) => onUpdate({ name })} />
            {/* Shared with you to view only; an agent you can edit shows no tag. */}
            {agent.access === 'view' && (
              <span className="-mt-[6px] flex h-[24px] items-center gap-[6px] rounded-[var(--radius-pill)] bg-grey-100 px-[10px] text-xs font-medium text-grey-800">
                <Eye size={14} strokeWidth={STROKE} aria-hidden />
                View only
              </span>
            )}
            <PillTabs label="Agent settings" tabs={TABS} value={tab} onChange={setTab} idPrefix={ids} panelId={`${ids}-panel`} />
          </div>

          <div key={agent.id} id={`${ids}-panel`} role="tabpanel" aria-labelledby={`${ids}-${tab}`} className="pt-[20px]">
            {tab === 'edit' && <AgentEdit agent={agent} models={models} onUpdate={onUpdate} />}
            {tab === 'routine' && <RoutineTab agent={agent} onUpdate={onUpdate} onRun={onRun} />}
            {tab === 'skills' && <SkillsTab agent={agent} onUpdate={onUpdate} />}
          </div>
        </div>
      </aside>
  )
}

/** The avatar; hovering shows a pencil, clicking opens the choices. Picking applies at once and keeps it open. */
function AvatarPicker({ agent, onPick }: { agent: ChatAgent; onPick: (look: AvatarLook) => void }) {
  const { open, setOpen, root, trigger } = useDismissable()
  const look = agent.look ?? { shape: ORIGINALS[0].id, color: AVATAR_COLORS[0].id }
  const original = ORIGINALS.some((o) => o.id === look.shape)
  const choices = [...ORIGINALS.map((o) => ({ id: o.id, label: o.label })), ...AVATAR_SHAPES]

  return (
    <div ref={root}>
      <button
        ref={trigger}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={`Change ${agent.name}’s avatar`}
        aria-haspopup="dialog"
        aria-expanded={open}
        title="Change avatar"
        className={`group/avatar relative block size-[72px] cursor-pointer overflow-hidden rounded-[var(--radius-pill)] border border-solid border-rule bg-surface ${ring}`}
      >
        <img src={agent.avatar} alt="" className="size-full object-cover" />
        <span className={`absolute inset-0 flex items-center justify-center bg-grey-950/55 text-white transition-opacity duration-150 group-hover/avatar:opacity-100 group-focus-visible/avatar:opacity-100 ${open ? 'opacity-100' : 'opacity-0'}`}>
          <Pencil size={18} strokeWidth={STROKE} aria-hidden />
        </span>
      </button>
      {open && (
        <div role="dialog" aria-label="Choose an avatar" className="menu-pop absolute inset-x-[16px] z-30 mt-[12px] flex max-h-[calc(100dvh-180px)] flex-col gap-[20px] overflow-y-auto rounded-[var(--radius-composer)] border border-solid border-rule bg-surface px-[14px] py-[18px] shadow-[var(--shadow-lifted)] [scrollbar-width:thin]">
          <div role="group" aria-label="Avatar" className="grid grid-cols-5 gap-x-[4px] gap-y-[8px]">
            {choices.map((c) => {
              const on = c.id === look.shape
              return (
                <button
                  key={c.id}
                  type="button"
                  aria-label={c.label}
                  aria-pressed={on}
                  title={c.label}
                  onClick={() => onPick({ ...look, shape: c.id })}
                  className={`flex aspect-square cursor-pointer items-center justify-center rounded-[var(--radius-control)] border-2 border-solid p-[2px] transition-colors ${on ? 'border-grey-400' : 'border-transparent hover:bg-grey-50'} ${ring}`}
                >
                  <img src={avatarSrc({ shape: c.id, color: look.color })} alt="" className="aspect-square w-full max-w-[46px] rounded-[var(--radius-pill)] object-cover" />
                </button>
              )
            })}
          </div>
          {/* Two centred rows, six and four. */}
          <div role="group" aria-label="Colour" className="mx-auto flex w-[212px] max-w-full flex-wrap justify-center gap-[6px]">
            {AVATAR_COLORS.map((c) => {
              /* The supplied illustrations keep their own colours, so none is marked for them. */
              const on = !original && c.id === look.color
              return (
                <button
                  key={c.id}
                  type="button"
                  aria-label={c.label}
                  aria-pressed={on}
                  title={c.label}
                  onClick={() => onPick({ ...look, color: c.id })}
                  className={`flex size-[30px] cursor-pointer items-center justify-center rounded-[var(--radius-pill)] border-[1.5px] border-solid transition-colors ${on ? 'border-grey-400' : 'border-transparent hover:border-grey-200'} ${ring}`}
                >
                  <span className={`size-[22px] rounded-[var(--radius-pill)] ${c.swatch}`} />
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

/** The name, editable where it stands. Enter or leaving it saves; Escape, or leaving it empty, puts the old name back. */
function NameField({ name, onRename }: { name: string; onRename: (name: string) => void }) {
  const [editing, setEditing] = useState(false)
  const cancelled = useRef(false)

  if (!editing)
    return (
      <h2 className="max-w-full">
        <button
          type="button"
          onClick={() => {
            cancelled.current = false
            setEditing(true)
          }}
          title="Rename"
          className={`group/name relative max-w-full cursor-text rounded-[var(--radius-xs)] px-[30px] py-[4px] text-center text-[length:var(--text-lg)]/[var(--leading-snug)] font-medium break-words text-grey-950 transition-colors hover:bg-grey-50 ${ring}`}
        >
          {name}
          {/* Says it can be renamed; its room is kept, so the name stays in the middle. */}
          <Pencil size={14} strokeWidth={STROKE} aria-hidden className="absolute top-1/2 right-[10px] -mt-[7px] text-grey-600 opacity-0 transition-opacity duration-150 group-hover/name:opacity-100 group-focus-visible/name:opacity-100 [@media(hover:none)]:opacity-100" />
        </button>
      </h2>
    )

  return (
    <input
      autoFocus
      defaultValue={name}
      maxLength={60}
      aria-label="Agent name"
      size={Math.min(Math.max(name.length, 8), 26)}
      onFocus={(e) => e.currentTarget.select()}
      onInput={(e) => (e.currentTarget.size = Math.min(Math.max(e.currentTarget.value.length, 8), 26))}
      onBlur={(e) => {
        const next = e.currentTarget.value.trim()
        if (!cancelled.current && next && next !== name) onRename(next)
        setEditing(false)
      }}
      onKeyDown={(e) => {
        if (e.key !== 'Enter' && e.key !== 'Escape') return
        e.stopPropagation()
        cancelled.current = e.key === 'Escape'
        e.currentTarget.blur()
      }}
      className="max-w-full rounded-[var(--radius-xs)] bg-grey-100 px-[10px] py-[4px] text-center text-[length:var(--text-lg)]/[var(--leading-snug)] font-medium text-grey-950 outline-none"
    />
  )
}

/** A white card of rows, as every tab is laid out. */
function Card({ children }: { children: ReactNode }) {
  return <div className="rounded-[var(--radius-card)] border border-solid border-rule bg-surface">{children}</div>
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const DAY_NAMES: Record<string, string> = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday' }

/** "Every Monday at 09:00" */
function schedule(r: Routine) {
  const when = r.every === 'Daily' ? 'Every day' : r.every === 'Weekdays' ? 'Monday to Friday' : r.every === 'Weekly' ? `Every ${DAY_NAMES[r.day ?? 'Mon']}` : `Day ${r.day ?? '1'} of each month`
  return `${when} at ${r.time}`
}

function Empty({ icon, title, body, action }: { icon: ReactNode; title: string; body: string; action: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-[6px] px-[16px] py-[28px] text-center">
      <span className="mb-[4px] flex size-[40px] items-center justify-center rounded-[var(--radius-pill)] bg-grey-50 text-grey-950">{icon}</span>
      <p className="text-sm font-medium text-grey-950">{title}</p>
      <p className="max-w-[30ch] text-sm/[var(--leading-relaxed)] text-grey-600">{body}</p>
      <div className="mt-[10px]">{action}</div>
    </div>
  )
}

const addButton = `flex h-[40px] w-full cursor-pointer items-center justify-center gap-[8px] rounded-[var(--radius-control)] bg-grey-50 text-sm font-medium text-grey-900 transition-colors hover:bg-grey-100 hover:text-grey-950 ${ring}`

function RoutineTab({ agent, onUpdate, onRun }: { agent: ChatAgent; onUpdate: (patch: Partial<ChatAgent>) => void; onRun: (r: Routine) => void }) {
  const routines = agent.routines ?? []
  /** The routine being written: its id, or 'new'. */
  const [editing, setEditing] = useState<string | null>(null)
  const [ran, setRan] = useState('')
  const save = (list: Routine[]) => onUpdate({ routines: list })
  const name = agent.name.split(' - ')[0]

  if (editing) {
    const current = routines.find((r) => r.id === editing)
    return (
      <RoutineForm
        value={current}
        onCancel={() => setEditing(null)}
        onSave={(r) => {
          save(current ? routines.map((x) => (x.id === r.id ? r : x)) : [...routines, r])
          setEditing(null)
        }}
      />
    )
  }

  if (!routines.length)
    return (
      <Empty
        icon={<Repeat size={18} strokeWidth={STROKE} aria-hidden />}
        title="No routines yet"
        body={`Give ${name} something to do on a schedule, without you asking each time.`}
        action={
          <button type="button" onClick={() => setEditing('new')} className={smallPrimary}>
            New routine
          </button>
        }
      />
    )

  return (
    <div className="flex flex-col gap-[10px]">
      <Card>
        <ul>
          {routines.map((r) => (
            <li key={r.id} className="flex items-center gap-[10px] border-b border-solid border-rule py-[12px] pr-[12px] pl-[14px] last:border-b-0">
              <div className="min-w-0 flex-1">
                <p className={`text-sm/[var(--leading-snug)] font-medium ${r.on ? 'text-grey-950' : 'text-grey-600'}`}>{r.name}</p>
                <p className="figures text-xs/[var(--leading-snug)] text-grey-500">{r.on ? schedule(r) : 'Paused'}</p>
              </div>
              <MenuButton
                label={`Options for ${r.name}`}
                title="Options"
                buttonClass={rowIcon}
                menuClass="top-[calc(100%+4px)] right-0"
                items={[
                  {
                    label: 'Run now',
                    onSelect: () => {
                      onRun(r)
                      setRan(r.name)
                    },
                  },
                  { label: 'Edit', onSelect: () => setEditing(r.id) },
                  { label: 'Delete', onSelect: () => save(routines.filter((x) => x.id !== r.id)), danger: true },
                ]}
              >
                <Ellipsis size={16} strokeWidth={STROKE} aria-hidden />
              </MenuButton>
              <Switch on={r.on} label={`${r.name} on schedule`} onChange={() => save(routines.map((x) => (x.id === r.id ? { ...x, on: !x.on } : x)))} />
            </li>
          ))}
        </ul>
      </Card>
      <button type="button" onClick={() => setEditing('new')} className={addButton}>
        <Plus size={18} strokeWidth={STROKE} aria-hidden />
        New routine
      </button>
      <p role="status" className="px-[2px] text-xs/[var(--leading-snug)] text-grey-500">
        {ran ? `“${ran}” is running now. You’ll find it in chat history under Routines.` : 'Each run becomes its own chat, under Routines in chat history.'}
      </p>
    </div>
  )
}

function RoutineForm({ value, onSave, onCancel }: { value?: Routine; onSave: (r: Routine) => void; onCancel: () => void }) {
  const [r, setR] = useState<Routine>(value ?? { id: `routine-${Date.now()}`, name: '', every: 'Weekdays', time: '09:00', on: true })
  const id = useId()
  const ready = r.name.trim() && r.time
  const submit = () => ready && onSave({ ...r, name: r.name.trim(), day: r.every === 'Weekly' ? (DAYS.includes(r.day ?? '') ? r.day : 'Mon') : r.every === 'Monthly' ? (/^\d+$/.test(r.day ?? '') ? r.day : '1') : undefined })

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
      onKeyDown={(e) => {
        if (e.key !== 'Escape') return
        e.stopPropagation()
        onCancel()
      }}
      className="flex flex-col gap-[14px]"
    >
      <div className="flex flex-col gap-[6px]">
        <label htmlFor={`${id}-name`} className="text-sm font-medium text-grey-950">
          What should it do?
        </label>
        <input id={`${id}-name`} autoFocus value={r.name} onChange={(e) => setR({ ...r, name: e.target.value })} placeholder="e.g. Send me new leads" className={`${field} h-[40px]`} />
      </div>
      <div className="grid grid-cols-2 gap-[10px]">
        <div className="flex flex-col gap-[6px]">
          <label htmlFor={`${id}-every`} className="text-sm font-medium text-grey-950">
            How often
          </label>
          <select id={`${id}-every`} value={r.every} onChange={(e) => setR({ ...r, every: e.target.value as Routine['every'] })} className={`${field} h-[40px] cursor-pointer`}>
            {['Daily', 'Weekdays', 'Weekly', 'Monthly'].map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-[6px]">
          <label htmlFor={`${id}-time`} className="text-sm font-medium text-grey-950">
            Time
          </label>
          <input id={`${id}-time`} type="time" value={r.time} onChange={(e) => setR({ ...r, time: e.target.value })} className={`${field} figures h-[40px]`} />
        </div>
        {(r.every === 'Weekly' || r.every === 'Monthly') && (
          <div className="col-span-2 flex flex-col gap-[6px]">
            <label htmlFor={`${id}-day`} className="text-sm font-medium text-grey-950">
              {r.every === 'Weekly' ? 'On' : 'Day of the month'}
            </label>
            <select id={`${id}-day`} value={r.day ?? (r.every === 'Weekly' ? 'Mon' : '1')} onChange={(e) => setR({ ...r, day: e.target.value })} className={`${field} h-[40px] cursor-pointer`}>
              {r.every === 'Weekly'
                ? DAYS.map((d) => (
                    <option key={d} value={d}>
                      {DAY_NAMES[d]}
                    </option>
                  ))
                : Array.from({ length: 28 }, (_, i) => <option key={i}>{i + 1}</option>)}
            </select>
          </div>
        )}
      </div>
      <div className="flex justify-end gap-[6px]">
        <button type="button" onClick={onCancel} className={smallQuiet}>
          Cancel
        </button>
        <button type="submit" disabled={!ready} className={smallPrimary}>
          {value ? 'Save' : 'Add routine'}
        </button>
      </div>
    </form>
  )
}

function SkillsTab({ agent, onUpdate }: { agent: ChatAgent; onUpdate: (patch: Partial<ChatAgent>) => void }) {
  const skills = agent.skills ?? []
  const [adding, setAdding] = useState(false)
  const save = (list: Skill[]) => onUpdate({ skills: list })
  const more = SKILL_LIBRARY.filter((s) => !skills.some((x) => x.id === s.id))
  const name = agent.name.split(' - ')[0]

  if (adding)
    return (
      <div
        onKeyDown={(e) => {
          if (e.key !== 'Escape') return
          e.stopPropagation()
          setAdding(false)
        }}
        className="flex flex-col gap-[10px]"
      >
        <p className="text-sm font-medium text-grey-950">Add skills</p>
        {more.length > 0 ? (
          <Card>
            <ul>
              {more.map((s) => (
                <li key={s.id} className="flex items-center gap-[10px] border-b border-solid border-rule py-[12px] pr-[12px] pl-[14px] last:border-b-0">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm/[var(--leading-snug)] font-medium text-grey-950">{s.name}</p>
                    <p className="text-xs/[var(--leading-snug)] text-grey-500">{s.about}</p>
                  </div>
                  <button type="button" onClick={() => save([...skills, { ...s, on: true }])} aria-label={`Add ${s.name}`} className={`h-[30px] shrink-0 cursor-pointer rounded-[var(--radius-pill)] border border-solid border-grey-200 bg-surface px-[12px] text-sm font-medium text-grey-950 transition-colors hover:bg-grey-50 ${ring}`}>
                    Add
                  </button>
                </li>
              ))}
            </ul>
          </Card>
        ) : (
          <p className="text-sm text-grey-600">{name} already has every skill in the library.</p>
        )}
        <div className="flex justify-end">
          <button type="button" autoFocus onClick={() => setAdding(false)} className={smallPrimary}>
            Done
          </button>
        </div>
      </div>
    )

  if (!skills.length)
    return (
      <Empty
        icon={<Sparkles size={18} strokeWidth={STROKE} aria-hidden />}
        title="No skills yet"
        body={`Add skills ${name} can use, or let it learn from how you edit its work.`}
        action={
          <button type="button" onClick={() => setAdding(true)} className={smallPrimary}>
            Add skill
          </button>
        }
      />
    )

  return (
    <div className="flex flex-col gap-[10px]">
      <Card>
        <ul>
          {skills.map((s) => (
            <li key={s.id} className="flex items-center gap-[10px] border-b border-solid border-rule py-[12px] pr-[12px] pl-[14px] last:border-b-0">
              <div className="min-w-0 flex-1">
                <p className={`text-sm/[var(--leading-snug)] font-medium ${s.on ? 'text-grey-950' : 'text-grey-600'}`}>{s.name}</p>
                <p className="text-xs/[var(--leading-snug)] text-grey-500">{s.about}</p>
                {s.learned && <span className="mt-[6px] inline-flex rounded-[var(--radius-pill)] bg-brand-50 px-[8px] py-[1px] text-xs text-grey-950">Learned</span>}
              </div>
              <MenuButton label={`Options for ${s.name}`} title="Options" buttonClass={rowIcon} menuClass="top-[calc(100%+4px)] right-0" items={[{ label: `Remove from ${name}`, onSelect: () => save(skills.filter((x) => x.id !== s.id)), danger: true }]}>
                <Ellipsis size={16} strokeWidth={STROKE} aria-hidden />
              </MenuButton>
              <Switch on={s.on} label={s.name} onChange={() => save(skills.map((x) => (x.id === s.id ? { ...x, on: !x.on } : x)))} />
            </li>
          ))}
        </ul>
      </Card>
      <button type="button" onClick={() => setAdding(true)} className={addButton}>
        <Plus size={18} strokeWidth={STROKE} aria-hidden />
        Add skill
      </button>
    </div>
  )
}
