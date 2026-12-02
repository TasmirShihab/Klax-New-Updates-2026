import { useId, useRef, useState, type ReactNode } from 'react'
import { ChevronDown, FileText, Plus, X } from 'lucide-react'
import { MenuButton, ring } from './Menu'
import { PickDialog } from './PickDialog'
import { Switch } from '../settings/account/parts'
import { ACTION_LIBRARY, DEFAULT_ACTIONS } from '../../lib/agentActions'
import excelLogo from '../../assets/img/brands/excel.png'
import type { ChatAgent } from '../../lib/agentChat'

const STROKE = 1.6
const field = 'w-full rounded-[var(--radius-control)] border border-solid border-rule bg-surface px-[12px] py-[10px] text-base/[var(--leading-relaxed)] text-grey-950 outline-none transition-colors placeholder:text-grey-500 focus:border-grey-400 sm:text-sm/[var(--leading-relaxed)]'
const pill = `flex h-[36px] shrink-0 cursor-pointer items-center gap-[6px] rounded-[var(--radius-pill)] border border-solid border-rule bg-grey-50 pr-[16px] pl-[12px] text-sm font-medium text-grey-900 transition-colors hover:bg-grey-100 hover:text-grey-950 ${ring}`

/** One part of the Edit tab, parted from the next by a line. */
function Part({ children }: { children: ReactNode }) {
  return <div className="border-b border-solid border-rule py-[16px] first:pt-0 last:border-b-0 last:pb-0">{children}</div>
}

function Title({ children, required, htmlFor, id }: { children: ReactNode; required?: boolean; htmlFor?: string; id?: string }) {
  const text = (
    <>
      {children}
      {required && (
        <span aria-hidden className="text-alert">
          *
        </span>
      )}
    </>
  )
  const look = 'text-sm/[var(--leading-snug)] font-medium text-grey-950'
  return htmlFor ? (
    <label htmlFor={htmlFor} className={look}>
      {text}
    </label>
  ) : (
    <h3 id={id} className={look}>
      {text}
    </h3>
  )
}

const hint = 'mt-[2px] text-xs/[var(--leading-snug)] text-grey-500'

/**
 * The agent panel's Edit tab: what it is, who can use it, the model, what it
 * knows and what it can do. The name is not here; it edits in place above.
 * Every change applies at once.
 */
export function AgentEdit({ agent, models, onUpdate }: { agent: ChatAgent; models: string[]; onUpdate: (patch: Partial<ChatAgent>) => void }) {
  const id = useId()
  const model = agent.model ?? models[0]
  const visibility = agent.visibility ?? 'Only me'
  const actions = agent.actions ?? DEFAULT_ACTIONS
  const [adding, setAdding] = useState(false)

  return (
    <div className="rounded-[var(--radius-card)] border border-solid border-rule bg-surface p-[14px]">
      <Part>
        <Title required htmlFor={`${id}-about`}>
          Description
        </Title>
        <textarea id={`${id}-about`} rows={3} required value={agent.about ?? ''} onChange={(e) => onUpdate({ about: e.target.value })} placeholder="What it does, in a sentence" className={`${field} mt-[8px] block min-h-[88px] resize-none field-sizing-content`} />
      </Part>

      <Part>
        <Title id={`${id}-visibility`}>Visibility</Title>
        <div role="radiogroup" aria-labelledby={`${id}-visibility`} className="mt-[10px] flex flex-wrap items-center gap-x-[20px] gap-y-[8px]">
          {([
            ['Only me', 'Only me'],
            ['Workspace', 'Everyone'],
          ] as const).map(([value, label]) => (
            <label key={value} className={`flex cursor-pointer items-center gap-[8px] text-sm ${visibility === value ? 'text-grey-950' : 'text-grey-600 hover:text-grey-950'}`}>
              <input type="radio" name={`${id}-visibility`} checked={visibility === value} onChange={() => onUpdate({ visibility: value })} className={`size-[18px] shrink-0 cursor-pointer appearance-none rounded-[var(--radius-pill)] border-[1.5px] border-solid border-grey-600 bg-surface transition-[border-width] duration-150 checked:border-[6px] checked:border-grey-950 ${ring}`} />
              {label}
            </label>
          ))}
        </div>
      </Part>

      <Part>
        <Title>Model</Title>
        <p className={hint}>Select the model that should power your agent.</p>
        <div className="mt-[10px]">
          <MenuButton
            label={`Model: ${model}. Change`}
            title="Change model"
            buttonClass="flex h-[40px] w-full cursor-pointer items-center justify-between gap-[8px] rounded-[var(--radius-control)] bg-grey-50 px-[12px] text-sm text-grey-900 transition-colors hover:bg-grey-100 hover:text-grey-950"
            menuClass="top-[calc(100%+4px)] inset-x-0"
            items={models.map((m) => ({ label: m, selected: m === model, onSelect: () => onUpdate({ model: m }) }))}
          >
            <span className="truncate">{model}</span>
            <ChevronDown size={16} strokeWidth={STROKE} aria-hidden className="shrink-0 text-grey-600" />
          </MenuButton>
        </div>
      </Part>

      <Part>
        <Knowledge agent={agent} onUpdate={onUpdate} />
      </Part>

      <Part>
        <Title>Actions</Title>
        <p className={hint}>Add actions that your agent can perform. External tools, web search, folders, and more.</p>
        {actions.length > 0 && (
          <ul className="mt-[10px] flex flex-col gap-[8px]">
            {ACTION_LIBRARY.filter((a) => actions.includes(a.id)).map((a) => (
              <li key={a.id} className="group/action relative flex items-center gap-[10px] rounded-[var(--radius-control)] bg-grey-50 p-[10px]">
                <span className="flex size-[32px] shrink-0 items-center justify-center rounded-[var(--radius-xs)] border border-solid border-rule bg-surface text-grey-950">
                  <a.Icon size={16} strokeWidth={STROKE} aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm/[var(--leading-snug)] font-medium text-grey-950 group-focus-within/action:pr-[24px] group-hover/action:pr-[24px] [@media(hover:none)]:pr-[24px]">{a.name}</span>
                  <span className="block text-xs/[var(--leading-snug)] text-grey-600">{a.about}</span>
                </span>
                <button type="button" onClick={() => onUpdate({ actions: actions.filter((x) => x !== a.id) })} aria-label={`Remove ${a.name}`} title="Remove" className={`absolute top-[6px] right-[6px] flex size-[24px] cursor-pointer items-center justify-center rounded-[var(--radius-xs)] text-grey-600 opacity-0 transition-opacity group-focus-within/action:opacity-100 group-hover/action:opacity-100 hover:bg-grey-200/60 hover:text-grey-950 [@media(hover:none)]:opacity-100 ${ring}`}>
                  <X size={14} strokeWidth={STROKE} aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
        <button type="button" aria-haspopup="dialog" aria-expanded={adding} onClick={() => setAdding(true)} className={`mt-[12px] ${pill}`}>
          <Plus size={16} strokeWidth={STROKE} aria-hidden />
          Add action
        </button>
      </Part>

      <Part>
        <Title htmlFor={`${id}-instructions`}>Instructions</Title>
        <p className={hint}>Read before every chat. Changes apply from the next message.</p>
        <textarea id={`${id}-instructions`} rows={5} value={agent.instructions ?? ''} onChange={(e) => onUpdate({ instructions: e.target.value })} placeholder="How it should work, and what to avoid" className={`${field} mt-[10px] block max-h-[320px] min-h-[120px] resize-none field-sizing-content`} />
      </Part>

      {adding && (
        <PickDialog
          title="Actions"
          subtitle={`What ${agent.name.split(' - ')[0]} can do in a chat.`}
          items={ACTION_LIBRARY.map((a) => ({ id: a.id, label: a.name, meta: a.about, icon: <a.Icon size={18} strokeWidth={STROKE} aria-hidden className="text-grey-950" /> }))}
          value={actions}
          onClose={() => setAdding(false)}
          onSave={(ids) => {
            onUpdate({ actions: ids })
            setAdding(false)
          }}
        />
      )}
    </div>
  )
}

/** Files the agent reads in every chat. Attached with the button or dropped on the box. */
function Knowledge({ agent, onUpdate }: { agent: ChatAgent; onUpdate: (patch: Partial<ChatAgent>) => void }) {
  const on = agent.knowledge?.on ?? true
  const files = agent.knowledge?.files ?? []
  const input = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)
  const save = (patch: { on?: boolean; files?: string[] }) => onUpdate({ knowledge: { on, files, ...patch } })
  const add = (list: FileList | null) => save({ files: [...files, ...[...(list ?? [])].map((f) => f.name).filter((n) => !files.includes(n))] })

  return (
    <>
      <div className="flex items-start justify-between gap-[12px]">
        <div className="min-w-0">
          <Title>Knowledge</Title>
          <p className={hint}>Directly attach files to the project and all its chats as knowledge.</p>
        </div>
        <Switch on={on} label="Knowledge" onChange={() => save({ on: !on })} />
      </div>
      {on && (
        <>
          <div
            onDragOver={(e) => {
              e.preventDefault()
              setOver(true)
            }}
            onDragLeave={() => setOver(false)}
            onDrop={(e) => {
              e.preventDefault()
              setOver(false)
              add(e.dataTransfer.files)
            }}
            className={`mt-[12px] flex h-[124px] items-center justify-center rounded-[var(--radius-control)] border border-dashed transition-colors ${over ? 'border-grey-950 bg-brand-50' : 'border-rule-strong bg-grey-50'}`}
          >
            <Sheets />
          </div>
          {files.length > 0 && (
            <ul className="mt-[8px] flex flex-col gap-[2px]">
              {files.map((n) => (
                <li key={n} className="flex h-[36px] items-center gap-[8px] rounded-[var(--radius-xs)] pr-[2px] pl-[6px] hover:bg-grey-50">
                  <FileText size={16} strokeWidth={STROKE} aria-hidden className="shrink-0 text-grey-600" />
                  <span className="min-w-0 flex-1 truncate text-sm text-grey-950" title={n}>
                    {n}
                  </span>
                  <button type="button" onClick={() => save({ files: files.filter((x) => x !== n) })} aria-label={`Remove ${n}`} title="Remove" className={`flex size-[28px] shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-xs)] text-grey-600 hover:bg-grey-200/60 hover:text-grey-950 ${ring}`}>
                    <X size={14} strokeWidth={STROKE} aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <input
            ref={input}
            type="file"
            multiple
            className="hidden"
            onChange={(e) => {
              add(e.target.files)
              e.target.value = ''
            }}
          />
          <div className="mt-[12px] flex items-center gap-[10px]">
            <button type="button" onClick={() => input.current?.click()} className={pill}>
              <Plus size={16} strokeWidth={STROKE} aria-hidden />
              Attach
            </button>
            <span className="text-xs/[var(--leading-snug)] text-grey-500">or drag and drop files here</span>
          </div>
        </>
      )}
    </>
  )
}

/** Three sheets fanned out, saying what can be attached. */
function Sheets() {
  const sheet = 'flex h-[48px] w-[40px] items-center justify-center rounded-[var(--radius-xs)] bg-surface shadow-[var(--shadow-lifted)]'
  const tag = 'rounded-[var(--radius-pill)] px-[7px] text-[9px]/[14px] font-medium text-white'
  return (
    <span aria-hidden className="flex items-end">
      <span className="-mr-[4px] flex -rotate-[12deg] flex-col items-center gap-[4px]">
        <span className={`bg-link ${tag}`}>Doc</span>
        <span className={sheet}>
          <FileText size={22} strokeWidth={STROKE} className="text-link" />
        </span>
      </span>
      <span className="relative z-10 mb-[8px] flex flex-col items-center gap-[4px]">
        <span className={`bg-alert ${tag}`}>PDF</span>
        <span className={sheet}>
          <FileText size={22} strokeWidth={STROKE} className="text-alert" />
        </span>
      </span>
      <span className="-ml-[4px] flex rotate-[12deg] flex-col items-center gap-[4px]">
        <span className={`bg-success ${tag}`}>Excel</span>
        <span className={sheet}>
          <img src={excelLogo} alt="" className="size-[22px] object-contain" />
        </span>
      </span>
    </span>
  )
}
