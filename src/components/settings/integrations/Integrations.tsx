import { WorkspaceSwitcher } from '../scope'
import { useEffect, useState } from 'react'
import { Check, Loader2, Plus, Search, TriangleAlert, Users } from 'lucide-react'
import { Dialog, buttonDanger, buttonPrimary, buttonQuiet } from '../Dialog'
import { Avatar } from '../teams/Popover'
import { StatusTag, inputClass, outlineButton, selectClass, solidButton } from '../account/parts'
import { CATEGORIES, isConnected, type Access, type Integration, type Who } from '../../../lib/integrations'
import { initials, workspace } from '../../../lib/team'
import type { TeamState } from '../../../lib/useTeamState'

type Show = 'all' | 'connected' | 'available'
type Open = { kind: 'connect' | 'manage' | 'disconnect'; id: string } | { kind: 'request' } | null

function AppIcon({ item, size = 40 }: { item: Integration; size?: number }) {
  const { Icon } = item
  return (
    <span aria-hidden style={{ width: size, height: size }} className="flex shrink-0 items-center justify-center rounded-[var(--radius-control)] bg-grey-50 text-grey-950">
      <Icon size={Math.round(size * 0.47)} strokeWidth={1.6} />
    </span>
  )
}

function Radio({ on, title, hint, name, onSelect }: { on: boolean; title: string; hint: string; name: string; onSelect: () => void }) {
  return (
    <label className={`flex cursor-pointer items-start gap-[12px] rounded-[var(--radius-field)] border border-solid p-[14px] ${on ? 'border-grey-900' : 'border-rule hover:border-grey-200'}`}>
      <input type="radio" name={name} checked={on} onChange={onSelect} className="mt-[3px] size-[16px] shrink-0 accent-grey-900" />
      <span className="flex min-w-0 flex-col gap-[2px]">
        <span className="text-sm/[var(--leading-snug)] font-medium text-grey-950">{title}</span>
        <span className="text-xs/[var(--leading-snug)] text-grey-500">{hint}</span>
      </span>
    </label>
  )
}

/** The two decisions behind every connection, shared by connecting and managing. */
function AccessFields({ item, access, who, people, team, onAccess, onWho, onPeople }: { item: Integration; access: Access; who: Who; people: string[]; team: TeamState; onAccess: (a: Access) => void; onWho: (w: Who) => void; onPeople: (p: string[]) => void }) {
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  const list = team.people.filter((p) => p.active && (!q || p.name.toLowerCase().includes(q) || p.email.toLowerCase().includes(q)))

  return (
    <>
      <fieldset className="flex flex-col gap-[8px]">
        <legend className="pb-[8px] text-sm font-medium text-grey-950">What can Klax do in {item.name}?</legend>
        <Radio name="access" on={access === 'read'} title="Read only" hint={item.reads} onSelect={() => onAccess('read')} />
        <Radio name="access" on={access === 'write'} title="Read and make changes" hint={`${item.reads}. ${item.changes}`} onSelect={() => onAccess('write')} />
      </fieldset>
      <fieldset className="flex flex-col gap-[8px]">
        <legend className="pb-[8px] text-sm font-medium text-grey-950">Who can use it?</legend>
        <Radio name="who" on={who === 'everyone'} title="Everyone in your workspace" hint={workspace} onSelect={() => onWho('everyone')} />
        <Radio name="who" on={who === 'some'} title="Only certain people" hint={who === 'some' ? `${people.length} selected` : 'Choose who gets access'} onSelect={() => onWho('some')} />
        {who === 'some' && (
          <div className="flex flex-col gap-[8px]">
            <label className="flex h-[40px] items-center gap-[10px] rounded-[var(--radius-control)] border border-solid border-rule px-[12px] text-grey-500 focus-within:border-grey-400">
              <Search size={16} className="shrink-0" aria-hidden />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name or email" aria-label="Search people" className="w-full min-w-0 bg-transparent text-sm text-grey-900 outline-none placeholder:text-grey-500" />
            </label>
            <ul className="max-h-[188px] divide-y divide-rule overflow-y-auto rounded-[var(--radius-card)] border border-solid border-rule">
              {list.map((p) => (
                <li key={p.id}>
                  <label className="flex cursor-pointer items-center gap-[12px] px-[14px] py-[8px] hover:bg-grey-50">
                    <input type="checkbox" checked={people.includes(p.id)} onChange={() => onPeople(people.includes(p.id) ? people.filter((x) => x !== p.id) : [...people, p.id])} className="size-[16px] shrink-0 accent-grey-900" />
                    <Avatar name={initials(p.name)} />
                    <span className="min-w-0 flex-1 truncate text-sm text-grey-950">{p.name}</span>
                  </label>
                </li>
              ))}
              {list.length === 0 && <li className="px-[14px] py-[20px] text-center text-sm text-grey-500">No one matches.</li>}
            </ul>
          </div>
        )}
      </fieldset>
    </>
  )
}

function ConnectDialog({ item, team, onDone, onClose }: { item: Integration; team: TeamState; onDone: (patch: Partial<Integration>) => void; onClose: () => void }) {
  const [access, setAccess] = useState<Access>('read')
  const [who, setWho] = useState<Who>('everyone')
  const [people, setPeople] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const blocked = who === 'some' && people.length === 0

  /* Stands in for the app's own sign-in page, which opens here in the real product. */
  function start() {
    setBusy(true)
    setTimeout(() => onDone({ access, who, people }), 900)
  }

  return (
    <Dialog
      title={`Connect ${item.name}`}
      subtitle={`You'll sign in to ${item.name} next to approve this. Klax only sees what that account can see.`}
      width={560}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={buttonQuiet}>Cancel</button>
          <button type="button" disabled={busy || blocked} onClick={start} className={`${buttonPrimary} flex items-center gap-[8px]`}>
            {busy && <Loader2 size={16} className="animate-spin" aria-hidden />}
            {busy ? 'Connecting' : `Continue to ${item.name}`}
          </button>
        </>
      }
    >
      <AccessFields item={item} access={access} who={who} people={people} team={team} onAccess={setAccess} onWho={setWho} onPeople={setPeople} />
    </Dialog>
  )
}

function ManageDialog({ item, team, onSave, onReconnect, onDisconnect, onClose }: { item: Integration; team: TeamState; onSave: (patch: Partial<Integration>) => void; onReconnect: () => void; onDisconnect: () => void; onClose: () => void }) {
  const [access, setAccess] = useState(item.access)
  const [who, setWho] = useState(item.who)
  const [people, setPeople] = useState(item.people)
  const dirty = access !== item.access || who !== item.who || people !== item.people
  const blocked = who === 'some' && people.length === 0

  return (
    <Dialog
      title={item.name}
      subtitle={item.does}
      width={600}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onDisconnect} className="mr-auto h-[40px] cursor-pointer rounded-[var(--radius-pill)] px-[12px] text-sm font-medium whitespace-nowrap text-alert hover:bg-alert-tint">Disconnect</button>
          <button type="button" onClick={onClose} className={buttonQuiet}>Cancel</button>
          <button type="button" disabled={!dirty || blocked} onClick={() => onSave({ access, who, people })} className={buttonPrimary}>Save changes</button>
        </>
      }
    >
      {item.status === 'attention' && (
        <div className="flex flex-wrap items-center gap-[12px] rounded-[var(--radius-control)] bg-caution-tint px-[14px] py-[10px]">
          <p className="flex min-w-0 flex-1 basis-[220px] items-start gap-[8px] text-sm/[var(--leading-snug)] text-caution">
            <TriangleAlert size={16} className="mt-[1px] shrink-0" aria-hidden />
            Access to {item.name} has expired, so agents can't use it until you reconnect.
          </p>
          <button type="button" onClick={onReconnect} className={outlineButton}>Reconnect</button>
        </div>
      )}
      <dl className="flex flex-col gap-[8px] rounded-[var(--radius-control)] bg-grey-50 px-[14px] py-[12px] text-sm/[var(--leading-snug)]">
        {(
          [
            ['Connected account', item.account],
            ['Connected by', item.connectedBy],
            ['Connected on', item.connectedOn],
            ['Agents using it', item.agents.length ? item.agents.join(', ') : 'None yet'],
          ] as const
        ).map(([k, v]) => (
          <div key={k} className="grid grid-cols-[148px_minmax(0,1fr)] gap-[12px]">
            <dt className="text-grey-600">{k}</dt>
            <dd className="break-words text-grey-950">{v}</dd>
          </div>
        ))}
      </dl>
      <AccessFields item={item} access={access} who={who} people={people} team={team} onAccess={setAccess} onWho={setWho} onPeople={setPeople} />
    </Dialog>
  )
}

function RequestDialog({ onSend, onClose }: { onSend: (name: string) => void; onClose: () => void }) {
  const [name, setName] = useState('')
  const [why, setWhy] = useState('')
  return (
    <Dialog
      title="Request an app"
      subtitle="Tell us what your team needs. We use requests to decide what to add next."
      width={480}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={buttonQuiet}>Cancel</button>
          <button type="button" disabled={!name.trim()} onClick={() => onSend(name.trim())} className={buttonPrimary}>Send request</button>
        </>
      }
    >
      <label className="flex flex-col gap-[6px]">
        <span className="text-sm font-medium text-grey-950">Which app?</span>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="For example: Zendesk" className={inputClass} />
      </label>
      <label className="flex flex-col gap-[6px]">
        <span className="text-sm font-medium text-grey-950">What would you use it for? <span className="font-normal text-grey-500">(optional)</span></span>
        <textarea rows={3} value={why} onChange={(e) => setWhy(e.target.value)} className="resize-none rounded-[var(--radius-field)] border border-solid border-rule px-[14px] py-[10px] text-sm text-grey-950 outline-none focus:border-grey-400" />
      </label>
    </Dialog>
  )
}

const whoLabel = (i: Integration) => (i.who === 'everyone' ? 'Everyone' : `${i.people.length} ${i.people.length === 1 ? 'person' : 'people'}`)
const accessLabel = (i: Integration) => (i.access === 'read' ? 'Read only' : 'Read and change')

/**
 * Admin Settings · Integrations. What's connected comes first, with anything broken
 * saying so; the rest of the catalogue sits below. Admins decide what an app may
 * do and who gets it. Each person then narrows it in Account · Tool permissions.
 */
export function Integrations({ team }: { team: TeamState }) {
  const { integrations, setIntegrations } = team
  const [query, setQuery] = useState('')
  const [show, setShow] = useState<Show>('all')
  const [category, setCategory] = useState('all')
  const [open, setOpen] = useState<Open>(null)
  const [toast, setToast] = useState('')

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 4000)
    return () => clearTimeout(t)
  }, [toast])

  const update = (id: string, patch: Partial<Integration>) => setIntegrations((list) => list.map((i) => (i.id === id ? { ...i, ...patch } : i)))
  const q = query.trim().toLowerCase()
  const matches = integrations.filter((i) => (category === 'all' || i.category === category) && (!q || i.name.toLowerCase().includes(q) || i.does.toLowerCase().includes(q)))
  const connected = matches.filter(isConnected).sort((a, b) => Number(b.status === 'attention') - Number(a.status === 'attention'))
  const available = matches.filter((i) => !isConnected(i))
  const pills: [Show, string, number][] = [
    ['all', 'All', integrations.length],
    ['connected', 'Connected', integrations.filter(isConnected).length],
    ['available', 'Available', integrations.filter((i) => !isConnected(i)).length],
  ]
  const current = open && 'id' in open ? integrations.find((i) => i.id === open.id) : undefined
  const nothing = (show !== 'available' ? connected.length : 0) + (show !== 'connected' ? available.length : 0) === 0

  return (
    <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-[24px] px-[16px] pt-[32px] pb-[64px] md:px-[40px]">
      <header className="flex flex-wrap items-start justify-between gap-[16px]">
        <div className="flex min-w-0 flex-1 basis-[280px] flex-col gap-[4px]">
          <h1 className="text-[length:var(--text-title)]/[var(--leading-snug)] font-medium text-grey-950">Integrations</h1>
          <p className="text-sm/[var(--leading-snug)] text-grey-500">Connect the apps your team uses, so Buddy and your agents can work with them.</p>
        </div>
        <div className="flex flex-wrap items-center gap-[8px]">
          <WorkspaceSwitcher />
          <button type="button" onClick={() => setOpen({ kind: 'request' })} className="flex h-[40px] shrink-0 cursor-pointer items-center gap-[8px] rounded-[var(--radius-pill)] bg-grey-950 px-[18px] text-sm font-medium text-white hover:bg-grey-800">
            <Plus size={16} aria-hidden /> Request an app
          </button>
        </div>
      </header>

      <div className="flex flex-wrap items-center gap-[10px]">
        <label className="flex h-[40px] min-w-[200px] flex-1 items-center gap-[10px] rounded-[var(--radius-control)] border border-solid border-rule bg-surface px-[12px] text-grey-500 focus-within:border-grey-400 md:max-w-[320px]">
          <Search size={16} className="shrink-0" aria-hidden />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search apps" aria-label="Search apps" className="w-full min-w-0 bg-transparent text-sm text-grey-900 outline-none placeholder:text-grey-500" />
        </label>
        <div role="radiogroup" aria-label="Show" className="flex flex-wrap gap-[6px]">
          {pills.map(([id, label, count]) => (
            <button key={id} type="button" role="radio" aria-checked={show === id} onClick={() => setShow(id)} className={`flex h-[36px] cursor-pointer items-center gap-[6px] rounded-[var(--radius-pill)] border border-solid px-[12px] text-sm ${show === id ? 'border-grey-900 bg-grey-900 text-white' : 'border-rule bg-surface text-grey-600 hover:text-grey-950'}`}>
              {label} <span className={`figures text-xs ${show === id ? 'text-grey-200' : 'text-grey-500'}`}>{count}</span>
            </button>
          ))}
        </div>
        <select aria-label="Category" value={category} onChange={(e) => setCategory(e.target.value)} className={`${selectClass} h-[40px] md:ml-auto md:w-[200px]`}>
          <option value="all">All categories</option>
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>

      {show !== 'available' && connected.length > 0 && (
        <section aria-labelledby="connected-h" className="@container flex flex-col gap-[12px]">
          <h2 id="connected-h" className="text-base/[var(--leading-snug)] font-medium text-grey-950">Connected</h2>
          <ul className="rounded-[var(--radius-card)] border border-solid border-rule bg-surface">
            {connected.map((i) => {
              const broken = i.status === 'attention'
              return (
                <li key={i.id} className="flex flex-wrap items-center gap-x-[16px] gap-y-[10px] border-b border-solid border-rule p-[16px] last:border-b-0">
                  <div className="flex min-w-0 flex-1 basis-[160px] items-center gap-[14px]">
                    <AppIcon item={i} />
                    <div className="flex min-w-0 flex-col gap-[2px]">
                      <span className="flex flex-wrap items-center gap-x-[8px] gap-y-[2px] text-sm/[var(--leading-relaxed)] font-medium text-grey-950">
                        {i.name}
                        {broken ? (
                          <span className="rounded-[var(--radius-pill)] bg-caution-tint px-[8px] text-xs/[20px] font-medium text-caution">Needs reconnecting</span>
                        ) : (
                          <StatusTag on>Connected</StatusTag>
                        )}
                      </span>
                      <span className="text-xs/[var(--leading-snug)] text-grey-500">{broken ? "Agents can't use this until you reconnect" : i.does}</span>
                    </div>
                  </div>
                  <dl className="figures order-last flex w-full flex-wrap items-center gap-x-[20px] gap-y-[4px] pl-[54px] text-sm text-grey-600 @4xl:order-none @4xl:w-auto @4xl:pl-0">
                    <div>
                      <dt className="sr-only">Access</dt>
                      <dd>{accessLabel(i)}</dd>
                    </div>
                    <div className="flex items-center gap-[6px]">
                      <dt><Users size={14} aria-label="Who can use it" /></dt>
                      <dd>{whoLabel(i)}</dd>
                    </div>
                    <div>
                      <dt className="sr-only">Agents</dt>
                      <dd>{i.agents.length} {i.agents.length === 1 ? 'agent' : 'agents'}</dd>
                    </div>
                  </dl>
                  <div className="flex items-center gap-[8px]">
                    {broken && (
                      <button
                        type="button"
                        onClick={() => {
                          update(i.id, { status: 'connected' })
                          setToast(`${i.name} reconnected`)
                        }}
                        className={solidButton}
                      >
                        Reconnect
                      </button>
                    )}
                    <button type="button" aria-label={`Manage ${i.name}`} onClick={() => setOpen({ kind: 'manage', id: i.id })} className={outlineButton}>Manage</button>
                  </div>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {show !== 'connected' && available.length > 0 && (
        <section aria-labelledby="available-h" className="flex flex-col gap-[12px]">
          <h2 id="available-h" className="text-base/[var(--leading-snug)] font-medium text-grey-950">Available</h2>
          <div className="@container">
            <ul className="grid auto-rows-fr grid-cols-1 gap-[16px] @xl:grid-cols-2 @4xl:grid-cols-3">
              {available.map((i) => (
                <li key={i.id} className="flex flex-col gap-[14px] rounded-[var(--radius-card)] border border-solid border-rule bg-surface p-[16px]">
                  <div className="flex items-start justify-between gap-[12px]">
                    <AppIcon item={i} />
                    <button type="button" aria-label={`Connect ${i.name}`} onClick={() => setOpen({ kind: 'connect', id: i.id })} className={outlineButton}>Connect</button>
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col gap-[2px]">
                    <h3 className="text-sm/[var(--leading-relaxed)] font-medium text-grey-950">{i.name}</h3>
                    <p className="text-sm/[var(--leading-snug)] text-grey-600">{i.does}</p>
                    <p className="mt-auto pt-[6px] text-xs/[var(--leading-snug)] text-grey-500">{i.category}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {nothing && (
        <div className="flex flex-col items-center gap-[10px] rounded-[var(--radius-card)] border border-solid border-rule bg-surface px-[16px] py-[48px] text-center">
          <p className="text-sm text-grey-600">No apps match that. Tell us what you're looking for.</p>
          <button type="button" onClick={() => setOpen({ kind: 'request' })} className={outlineButton}>Request an app</button>
        </div>
      )}

      {open?.kind === 'connect' && current && (
        <ConnectDialog
          item={current}
          team={team}
          onClose={() => setOpen(null)}
          onDone={(patch) => {
            update(current.id, { ...patch, status: 'connected', account: 'selise-management', connectedBy: 'James Carter', connectedOn: 'Nov 1, 2026' })
            setShow('all')
            setQuery('')
            setOpen(null)
            setToast(`${current.name} connected`)
          }}
        />
      )}
      {open?.kind === 'manage' && current && (
        <ManageDialog
          item={current}
          team={team}
          onClose={() => setOpen(null)}
          onReconnect={() => {
            update(current.id, { status: 'connected' })
            setToast(`${current.name} reconnected`)
          }}
          onDisconnect={() => setOpen({ kind: 'disconnect', id: current.id })}
          onSave={(patch) => {
            update(current.id, patch)
            setOpen(null)
            setToast(`${current.name} updated`)
          }}
        />
      )}
      {open?.kind === 'disconnect' && current && (
        <Dialog
          title={`Disconnect ${current.name}?`}
          subtitle={current.agents.length ? `${current.agents.join(' and ')} will stop working with ${current.name}. You can connect it again later.` : `No agents use ${current.name} yet. You can connect it again later.`}
          width={460}
          onClose={() => setOpen({ kind: 'manage', id: current.id })}
          footer={
            <>
              <button type="button" onClick={() => setOpen({ kind: 'manage', id: current.id })} className={buttonQuiet}>Cancel</button>
              <button
                type="button"
                onClick={() => {
                  update(current.id, { status: 'available', access: 'read', who: 'everyone', people: [], agents: [] })
                  setOpen(null)
                  setToast(`${current.name} disconnected`)
                }}
                className={buttonDanger}
              >
                Disconnect
              </button>
            </>
          }
        />
      )}
      {open?.kind === 'request' && (
        <RequestDialog
          onClose={() => setOpen(null)}
          onSend={(name) => {
            setOpen(null)
            setToast(`Thanks. We've noted your request for ${name}.`)
          }}
        />
      )}

      <div role="status" aria-live="polite" className="pointer-events-none fixed bottom-[24px] left-1/2 z-[60] w-max max-w-[calc(100vw-32px)] -translate-x-1/2">
        {toast && (
          <p className="flex items-center gap-[8px] rounded-[var(--radius-pill)] bg-grey-950 px-[18px] py-[10px] text-sm text-white shadow-[var(--shadow-lifted)]">
            <Check size={15} aria-hidden /> {toast}
          </p>
        )}
      </div>
    </div>
  )
}
