import { useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import { ArrowUpDown, ChevronLeft, ChevronRight, Mail, MoreVertical, Search, SlidersHorizontal, X } from 'lucide-react'
import { Switch } from '../account/parts'
import { Avatar, Popover, menuItem, quietButton } from './Popover'
import { PlanPicker } from './PlanPicker'
import {
  ME_ID,
  PLAN_IDS,
  TEAM_PLANS,
  daysAgo,
  initials,
  noFilters,
  num,
  shortDate,
  type Filters,
  type Invite,
  type Person,
  type PlanId,
} from '../../../lib/team'

type SortKey = 'name' | 'plan' | 'credits' | 'lastLogin' | 'joined' | 'status'
type Column = 'credits' | 'lastLogin' | 'joined' | 'status'

const COLUMN_LABEL: Record<Column, string> = { credits: 'Credit access', lastLogin: 'Last login', joined: 'Joined on', status: 'Status' }
const COLUMN_WIDTH: Record<Column, string> = { credits: '132px', lastLogin: '104px', joined: '104px', status: '88px' }

/** Someone invited sits in the same table, marked as invited until they activate their account. */
type Row = Person & { invited?: boolean }

const inviteRow = (i: Invite): Row => ({ id: i.id, name: i.name ?? i.email, email: i.email, plan: i.plan, active: false, creditAccess: false, creditsUsed: 0, lastLogin: null, joined: i.invitedOn, invited: true })

function matches(p: Row, q: string, f: Filters, asked: boolean) {
  if (f.request === 'yes' && !asked) return false
  if (f.access !== 'any' && p.creditAccess !== (f.access === 'yes')) return false
  if (q && !p.name.toLowerCase().includes(q) && !p.email.toLowerCase().includes(q)) return false
  if (f.plan !== 'any' && (f.plan === 'none' ? p.plan !== null : p.plan !== f.plan)) return false
  if (f.status !== 'any' && p.active !== (f.status === 'active')) return false
  if (f.joined !== 'any' && daysAgo(p.joined) > Number(f.joined)) return false
  if (f.login === 'invited' && !p.invited) return false
  if (f.login === 'never' && (p.lastLogin || p.invited)) return false
  if ((f.login === '7' || f.login === '30') && (!p.lastLogin || daysAgo(p.lastLogin) > Number(f.login))) return false
  return true
}

const SORTERS: Record<SortKey, (a: Row, b: Row) => number> = {
  name: (a, b) => a.name.localeCompare(b.name),
  plan: (a, b) => (a.plan ? TEAM_PLANS[a.plan].name : '~').localeCompare(b.plan ? TEAM_PLANS[b.plan].name : '~'),
  credits: (a, b) => Number(a.creditAccess) - Number(b.creditAccess) || a.creditsUsed - b.creditsUsed,
  lastLogin: (a, b) => (a.lastLogin ?? '').localeCompare(b.lastLogin ?? ''),
  joined: (a, b) => a.joined.localeCompare(b.joined),
  status: (a, b) => Number(b.active) - Number(a.active),
}

export function StatusPill({ active }: { active: boolean }) {
  return (
    <span className={`inline-flex items-center rounded-[var(--radius-pill)] px-[10px] py-[3px] text-xs font-medium ${active ? 'bg-success-tint text-success' : 'bg-grey-100 text-grey-600'}`}>
      {active ? 'Active' : 'Inactive'}
    </span>
  )
}

function FilterSelect({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <label className="flex flex-col gap-[6px]">
      <span className="text-xs font-medium text-grey-600">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="h-[38px] w-full cursor-pointer rounded-[var(--radius-control)] border border-solid border-rule bg-surface px-[10px] text-sm text-grey-900">
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </label>
  )
}

function FilterMenu({ filters, onChange }: { filters: Filters; onChange: (f: Filters) => void }) {
  const count = (Object.keys(noFilters) as (keyof Filters)[]).filter((k) => filters[k] !== noFilters[k]).length
  return (
    <Popover
      width={280}
      trigger={({ open, toggle }) => (
        <button type="button" aria-expanded={open} onClick={toggle} className={quietButton}>
          <SlidersHorizontal size={16} strokeWidth={1.6} aria-hidden />
          Filter
          {count > 0 && <span className="figures min-w-[20px] rounded-[var(--radius-pill)] bg-grey-900 px-[6px] text-center text-xs/[20px] text-white">{count}</span>}
        </button>
      )}
    >
      {() => (
        <div className="flex flex-col gap-[12px] p-[10px]">
          <FilterSelect
            label="Plan"
            value={filters.plan}
            onChange={(plan) => onChange({ ...filters, plan: plan as Filters['plan'] })}
            options={[['any', 'Any plan'], ...PLAN_IDS.map((id): [string, string] => [id, TEAM_PLANS[id].name]), ['none', 'No plan']]}
          />
          <FilterSelect
            label="Status"
            value={filters.status}
            onChange={(status) => onChange({ ...filters, status: status as Filters['status'] })}
            options={[['any', 'Any status'], ['active', 'Active'], ['inactive', 'Inactive']]}
          />
          <FilterSelect
            label="Joined on"
            value={filters.joined}
            onChange={(joined) => onChange({ ...filters, joined: joined as Filters['joined'] })}
            options={[['any', 'Any time'], ['30', 'Last 30 days'], ['90', 'Last 90 days']]}
          />
          <FilterSelect
            label="Last login"
            value={filters.login}
            onChange={(login) => onChange({ ...filters, login: login as Filters['login'] })}
            options={[['any', 'Any time'], ['7', 'Last 7 days'], ['30', 'Last 30 days'], ['never', 'Never'], ['invited', 'Invited']]}
          />
          <FilterSelect
            label="Request"
            value={filters.request}
            onChange={(request) => onChange({ ...filters, request: request as Filters['request'] })}
            options={[['any', 'Anyone'], ['yes', 'Has a request']]}
          />
          <FilterSelect
            label="Credit access"
            value={filters.access}
            onChange={(access) => onChange({ ...filters, access: access as Filters['access'] })}
            options={[['any', 'Anyone'], ['yes', 'Has access'], ['no', 'No access']]}
          />
          <button type="button" disabled={count === 0} onClick={() => onChange(noFilters)} className="h-[34px] cursor-pointer rounded-[var(--radius-control)] text-sm font-medium text-grey-900 hover:bg-grey-50 disabled:cursor-default disabled:text-grey-400 disabled:hover:bg-transparent">
            Clear filters
          </button>
        </div>
      )}
    </Popover>
  )
}

function ViewMenu({ shown, onChange }: { shown: Column[]; onChange: (c: Column[]) => void }) {
  return (
    <Popover
      width={200}
      align="right"
      trigger={({ open, toggle }) => (
        <button type="button" aria-expanded={open} onClick={toggle} className={quietButton}>
          View
        </button>
      )}
    >
      {() => (
        <>
          <p className="px-[10px] pt-[6px] pb-[4px] text-xs font-medium text-grey-600">Columns</p>
          {(Object.keys(COLUMN_LABEL) as Column[]).map((c) => (
            <label key={c} className={menuItem}>
              <input
                type="checkbox"
                checked={shown.includes(c)}
                onChange={() => onChange(shown.includes(c) ? shown.filter((x) => x !== c) : [...shown, c])}
                className="size-[16px] accent-grey-900"
              />
              {COLUMN_LABEL[c]}
            </label>
          ))}
        </>
      )}
    </Popover>
  )
}

function RowMenu({ person, onUsage, onAccess, onToggle, onRemove, onResend, onCancel }: { person: Row; onUsage: () => void; onAccess: () => void; onToggle: () => void; onRemove: () => void; onResend: () => void; onCancel: () => void }) {
  return (
    <Popover
      width={190}
      align="right"
      trigger={({ open, toggle }) => (
        <button
          type="button"
          aria-label={`More for ${person.name}`}
          aria-expanded={open}
          onClick={toggle}
          className="flex size-[32px] cursor-pointer items-center justify-center rounded-[var(--radius-control)] text-grey-600 hover:bg-grey-100 hover:text-grey-950"
        >
          <MoreVertical size={16} aria-hidden />
        </button>
      )}
    >
      {(close) => (
        person.invited ? (
          <>
            <button type="button" onClick={() => { close(); onResend() }} className={menuItem}>
              Resend invite
            </button>
            <div className="my-[4px] border-t border-solid border-rule" />
            <button type="button" onClick={() => { close(); onCancel() }} className={`${menuItem} text-alert hover:bg-alert-tint`}>
              Cancel invite
            </button>
          </>
        ) : (
        <>
          <button type="button" onClick={() => { close(); onUsage() }} className={menuItem}>
            View usage
          </button>
          {person.active && (
            <button type="button" onClick={() => { close(); onAccess() }} className={menuItem}>
              {person.creditAccess ? 'Remove credit access' : 'Give credit access'}
            </button>
          )}
          {person.id !== ME_ID && (
            <>
              <button type="button" onClick={() => { close(); onToggle() }} className={menuItem}>
                {person.active ? 'Deactivate' : 'Activate'}
              </button>
              <div className="my-[4px] border-t border-solid border-rule" />
              <button type="button" onClick={() => { close(); onRemove() }} className={`${menuItem} text-alert hover:bg-alert-tint`}>
                Remove from team
              </button>
            </>
          )}
        </>
        )
      )}
    </Popover>
  )
}

/**
 * Teams · People. Name and email share one column so the plan, the thing the
 * admin comes here to set, sits close to who it is for. Invited people are listed
 * here too. Below 576px of width the row folds: person on top, the rest under it.
 */
export function PeopleTab({
  people,
  invites,
  free,
  asks,
  onOpenRequests,
  onViewUsage,
  filters,
  onFilters,
  onAssign,
  onAccess,
  onToggle,
  onRemove,
  onResend,
  onCancelInvite,
}: {
  people: Person[]
  invites: Invite[]
  free: Record<PlanId, number>
  /** Who has a request waiting, and for what. */
  asks: Record<string, 'upgrade' | 'credits'>
  onOpenRequests: () => void
  onViewUsage: (id: string) => void
  filters: Filters
  onFilters: (f: Filters) => void
  onAssign: (ids: string[], plan: PlanId | null) => void
  onAccess: (ids: string[], on: boolean) => void
  onToggle: (ids: string[]) => void
  onRemove: (id: string) => void
  onResend: (i: Invite) => void
  onCancelInvite: (i: Invite) => void
}) {
  const [query, setQuery] = useState('')
  const [shown, setShown] = useState<Column[]>(['credits', 'lastLogin', 'status'])
  const [sort, setSort] = useState<{ key: SortKey; desc: boolean }>({ key: 'name', desc: false })
  const [picked, setPicked] = useState<string[]>([])
  const [page, setPage] = useState(0)
  const [perPage, setPerPage] = useState(10)

  const q = query.trim().toLowerCase()
  const rows = useMemo(() => {
    const all: Row[] = [...people, ...invites.map(inviteRow)]
    const list = all.filter((p) => matches(p, q, filters, !!asks[p.id])).sort(SORTERS[sort.key])
    return sort.desc ? list.reverse() : list
  }, [people, invites, q, filters, sort, asks])

  const pages = Math.max(1, Math.ceil(rows.length / perPage))
  const current = Math.min(page, pages - 1)
  const visible = rows.slice(current * perPage, (current + 1) * perPage)
  const allPicked = visible.length > 0 && visible.every((p) => picked.includes(p.id))
  const pickedPeople = picked.filter((id) => people.some((p) => p.id === id) || invites.some((i) => i.id === id))
  const invitedOnly = filters.login === 'invited'

  /* Fixed columns; only the person column flexes. Last login always shows, so the
     medium layout tightens the other columns to make room. Joined on is wide only. */
  const wide = (c: Column) => shown.includes(c)
  const columns = (['credits', 'lastLogin', 'joined', 'status'] as Column[]).filter(wide)
  const template: CSSProperties = {
    ['--cols-wide' as string]: ['20px', 'minmax(0,1fr)', '196px', ...columns.map((c) => COLUMN_WIDTH[c]), '32px'].join(' '),
    ['--cols-mid' as string]: ['20px', 'minmax(0,1fr)', '140px', ...columns.filter((c) => c !== 'joined').map((c) => ({ credits: '48px', lastLogin: '84px', joined: '', status: '78px' })[c]), '32px'].join(' '),
  }
  const gridClass = 'grid grid-cols-[20px_minmax(0,1fr)_32px] items-center gap-x-[12px] @xl:grid-cols-[var(--cols-mid)] @xl:gap-x-[8px] @4xl:grid-cols-[var(--cols-wide)] @4xl:gap-x-[16px]'

  const header = (id: SortKey, label: ReactNode, className = '') => {
    const on = sort.key === id
    return (
      <span aria-sort={on ? (sort.desc ? 'descending' : 'ascending') : 'none'} role="columnheader" className={className}>
        <button
          type="button"
          onClick={() => setSort({ key: id, desc: on ? !sort.desc : false })}
          className={`flex cursor-pointer items-center gap-[6px] text-sm font-medium whitespace-nowrap hover:text-grey-950 ${on ? 'text-grey-950' : 'text-grey-600'}`}
        >
          {label}
          <ArrowUpDown size={13} className={`hidden @4xl:block ${on ? 'text-grey-950' : 'text-grey-400'}`} aria-hidden />
        </button>
      </span>
    )
  }

  const creditCell = (p: Row) => (
    <div className="flex items-center gap-[8px]">
      <span className="text-xs text-grey-500 @xl:hidden">Credit access</span>
      {p.active && !p.invited ? (
        <Switch on={p.creditAccess} label={`${p.name} can use shared credits`} onChange={() => onAccess([p.id], !p.creditAccess)} />
      ) : (
        <span className="text-sm text-grey-500">–</span>
      )}
      {p.creditAccess && <span className="figures text-xs whitespace-nowrap text-grey-500 @xl:hidden @4xl:inline">{num(p.creditsUsed)} used</span>}
    </div>
  )

  return (
    <div className="flex flex-col gap-[16px]">
      {pickedPeople.length > 0 ? (
        <div className="flex min-h-[40px] flex-wrap items-center gap-[10px]">
          <span className="figures mr-[4px] text-sm font-medium text-grey-950">{pickedPeople.length} selected</span>
          <PlanPicker
            value={null}
            free={free}
            label={`Plan for ${pickedPeople.length} people`}
            className="w-[176px]"
            onPick={(plan) => {
              onAssign(pickedPeople, plan)
              setPicked([])
            }}
          />
          <button type="button" onClick={() => { onAccess(pickedPeople, true); setPicked([]) }} className={quietButton}>
            Give credit access
          </button>
          <button type="button" onClick={() => { onAccess(pickedPeople, false); setPicked([]) }} className={quietButton}>
            Remove credit access
          </button>
          <button type="button" onClick={() => { onToggle(pickedPeople); setPicked([]) }} className={quietButton}>
            Deactivate
          </button>
          <button type="button" onClick={() => setPicked([])} className="flex h-[40px] cursor-pointer items-center gap-[6px] px-[8px] text-sm text-grey-600 hover:text-grey-950">
            <X size={15} aria-hidden /> Clear
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-[10px]">
          <label className="flex h-[40px] min-w-[200px] flex-1 items-center gap-[10px] rounded-[var(--radius-control)] border border-solid border-rule bg-surface px-[12px] text-grey-500 focus-within:border-grey-400 md:max-w-[320px]">
            <Search size={16} className="shrink-0" aria-hidden />
            <input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setPage(0)
              }}
              placeholder="Search by name or email"
              aria-label="Search by name or email"
              className="w-full min-w-0 bg-transparent text-sm text-grey-900 outline-none placeholder:text-grey-500"
            />
          </label>
          <FilterMenu
            filters={filters}
            onChange={(f) => {
              onFilters(f)
              setPage(0)
            }}
          />
          <button
            type="button"
            aria-pressed={invitedOnly}
            onClick={() => {
              onFilters({ ...filters, login: invitedOnly ? 'any' : 'invited' })
              setPage(0)
            }}
            className={`flex h-[40px] shrink-0 cursor-pointer items-center gap-[8px] rounded-[var(--radius-control)] border border-solid px-[14px] text-sm font-medium ${invitedOnly ? 'border-grey-900 bg-grey-900 text-white' : 'border-rule bg-surface text-grey-900 hover:bg-grey-50'}`}
          >
            Invited
            <span className={`figures text-xs ${invitedOnly ? 'text-grey-200' : 'text-grey-500'}`}>{invites.length}</span>
          </button>
          <div className="ml-auto hidden md:block">
            <ViewMenu shown={shown} onChange={setShown} />
          </div>
        </div>
      )}

      <div className="@container rounded-[var(--radius-card)] border border-solid border-rule bg-surface" role="table" aria-label="People" style={template}>
        <div role="row" className={`${gridClass} hidden rounded-t-[var(--radius-card)] border-b border-solid border-rule bg-grey-50 px-[16px] py-[12px] @xl:grid`}>
          <span role="columnheader" className="flex">
            <input type="checkbox" aria-label="Select everyone on this page" checked={allPicked} onChange={() => setPicked(allPicked ? [] : visible.map((p) => p.id))} className="size-[16px] cursor-pointer accent-grey-900" />
          </span>
          {header('name', 'Name')}
          {header('plan', 'Plan')}
          {wide('credits') && header('credits', <><span className="@4xl:hidden">Credits</span><span className="hidden @4xl:inline">Credit access</span></>)}
          {wide('lastLogin') && header('lastLogin', 'Last login')}
          {wide('joined') && header('joined', 'Joined on', 'hidden @4xl:block')}
          {wide('status') && header('status', 'Status')}
          <span role="columnheader" aria-label="Actions" />
        </div>

        {visible.map((p) => (
          <div key={p.id} role="row" className={`${gridClass} gap-y-[10px] border-b border-solid border-rule px-[16px] py-[14px] last:rounded-b-[var(--radius-card)] last:border-b-0`}>
            <span role="cell" className="flex">
              <input
                type="checkbox"
                aria-label={`Select ${p.name}`}
                checked={picked.includes(p.id)}
                onChange={() => setPicked(picked.includes(p.id) ? picked.filter((x) => x !== p.id) : [...picked, p.id])}
                className="size-[16px] cursor-pointer accent-grey-900"
              />
            </span>
            <div role="cell" className="flex min-w-0 items-center gap-[12px]">
              <span className="contents @xl:hidden @4xl:contents">
                {p.invited ? (
                  <span aria-hidden className="flex size-[36px] shrink-0 items-center justify-center rounded-[var(--radius-pill)] bg-grey-50 text-grey-950">
                    <Mail size={16} strokeWidth={1.6} />
                  </span>
                ) : (
                  <Avatar name={initials(p.name)} />
                )}
              </span>
              <div className="flex min-w-0 flex-col">
                <span className="flex min-w-0 flex-wrap items-center gap-x-[8px]">
                  <span className="min-w-0 truncate text-sm/[var(--leading-relaxed)] font-medium text-grey-950">{p.name}{p.id === ME_ID && <span className="font-normal text-grey-500"> (you)</span>}</span>
                  {asks[p.id] && (
                    <button type="button" onClick={onOpenRequests} title="See this request" className="my-[1px] cursor-pointer rounded-[var(--radius-pill)] bg-caution-tint px-[8px] text-xs/[20px] font-medium whitespace-nowrap text-caution hover:underline">
                      {asks[p.id] === 'upgrade' ? 'Upgrade request' : 'Credit request'}
                    </button>
                  )}
                </span>
                <span title={p.email} className="truncate text-xs/[var(--leading-snug)] text-grey-500">{p.invited ? `Invited on ${shortDate(p.joined)}` : p.email}</span>
              </div>
            </div>
            <div className="order-last col-span-full flex flex-wrap items-center justify-between gap-[10px] pl-[32px] @xl:contents">
              <div role="cell" className="w-full @xl:w-auto">
                <PlanPicker value={p.plan} free={free} label={`Plan for ${p.name}`} onPick={(plan) => onAssign([p.id], plan)} />
              </div>
              {wide('credits') && <div role="cell">{creditCell(p)}</div>}
              {wide('lastLogin') && (
                <span role="cell" className="figures flex items-center gap-[8px] text-sm whitespace-nowrap text-grey-600">
                  <span className="text-xs text-grey-500 @xl:hidden">Last login</span>
                  {p.invited ? (
                    <span className="inline-flex rounded-[var(--radius-pill)] border border-solid border-rule px-[10px] py-[2px] text-xs font-medium text-grey-800">Invited</span>
                  ) : (
                    shortDate(p.lastLogin)
                  )}
                </span>
              )}
              {wide('joined') && (
                <span role="cell" className="figures hidden text-sm text-grey-600 @4xl:block">
                  {shortDate(p.joined)}
                </span>
              )}
              {wide('status') && (
                <span role="cell">
                  <StatusPill active={p.active} />
                </span>
              )}
            </div>
            <span role="cell" className="flex justify-end">
              <RowMenu person={p} onUsage={() => onViewUsage(p.id)} onAccess={() => onAccess([p.id], !p.creditAccess)} onToggle={() => onToggle([p.id])} onRemove={() => onRemove(p.id)} onResend={() => { const i = invites.find((x) => x.id === p.id); if (i) onResend(i) }} onCancel={() => { const i = invites.find((x) => x.id === p.id); if (i) onCancelInvite(i) }} />
            </span>
          </div>
        ))}

        {visible.length === 0 && (
          <div className="flex flex-col items-center gap-[10px] px-[16px] py-[48px] text-center">
            <p className="text-sm text-grey-600">No one matches that search or filter.</p>
            <button
              type="button"
              onClick={() => {
                setQuery('')
                onFilters(noFilters)
              }}
              className={quietButton}
            >
              Clear search and filters
            </button>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-[12px]">
        <label className="flex items-center gap-[10px] text-sm text-grey-600">
          Rows per page
          <select
            value={perPage}
            onChange={(e) => {
              setPerPage(Number(e.target.value))
              setPage(0)
            }}
            className="figures h-[36px] cursor-pointer rounded-[var(--radius-control)] border border-solid border-rule bg-surface px-[8px] text-sm text-grey-900"
          >
            {[10, 25, 50].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        <div className="flex items-center gap-[8px]">
          <span className="figures mr-[4px] text-sm text-grey-600">
            {rows.length === 0 ? '0' : `${current * perPage + 1}–${Math.min((current + 1) * perPage, rows.length)}`} of {rows.length}
          </span>
          <button type="button" aria-label="Previous page" disabled={current === 0} onClick={() => setPage(current - 1)} className="flex size-[36px] cursor-pointer items-center justify-center rounded-[var(--radius-control)] border border-solid border-rule bg-surface text-grey-900 hover:bg-grey-50 disabled:cursor-not-allowed disabled:text-grey-200 disabled:hover:bg-surface">
            <ChevronLeft size={16} aria-hidden />
          </button>
          <button type="button" aria-label="Next page" disabled={current >= pages - 1} onClick={() => setPage(current + 1)} className="flex size-[36px] cursor-pointer items-center justify-center rounded-[var(--radius-control)] border border-solid border-rule bg-surface text-grey-900 hover:bg-grey-50 disabled:cursor-not-allowed disabled:text-grey-200 disabled:hover:bg-surface">
            <ChevronRight size={16} aria-hidden />
          </button>
        </div>
      </div>
    </div>
  )
}
