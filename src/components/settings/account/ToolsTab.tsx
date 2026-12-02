import { useState } from 'react'
import { Check, ChevronDown, TriangleAlert } from 'lucide-react'
import { Popover, menuItem } from '../teams/Popover'
import { Card, outlineButton } from './parts'
import { PERMISSIONS, initialAppPermissions, initialTools, type Permission, type Tool } from '../../../lib/account'
import { canUse, type Integration } from '../../../lib/integrations'
import { ME_ID } from '../../../lib/team'
import { useScope } from '../scope'

const ALL: Permission[] = ['allow', 'changes', 'ask', 'off']
/** A tool that can't change anything has no "before changes" to ask about. */
const optionsFor = (changes: boolean) => ALL.filter((p) => changes || p !== 'changes')

function PermissionPicker({ value, options, label, onPick }: { value: Permission; options: Permission[]; label: string; onPick: (p: Permission) => void }) {
  return (
    <Popover
      width={300}
      align="right"
      className="w-full @2xl:w-[204px]"
      trigger={({ open, toggle }) => (
        <button type="button" aria-label={label} aria-expanded={open} onClick={toggle} className={`flex h-[38px] w-full cursor-pointer items-center justify-between gap-[8px] rounded-[var(--radius-control)] border border-solid bg-surface px-[12px] text-sm hover:bg-grey-50 ${open ? 'border-grey-400' : 'border-rule'} ${value === 'off' ? 'text-grey-500' : 'text-grey-950'}`}>
          <span className="truncate">{PERMISSIONS[value].label}</span>
          <ChevronDown size={15} className="shrink-0 text-grey-500" aria-hidden />
        </button>
      )}
    >
      {(close) => (
        <>
          {options.map((p) => (
            <button key={p} type="button" aria-pressed={value === p} onClick={() => { close(); onPick(p) }} className={`${menuItem} py-[8px]`}>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-sm/[var(--leading-snug)] font-medium text-grey-950">{PERMISSIONS[p].label}</span>
                <span className="text-xs/[var(--leading-snug)] text-grey-500">{PERMISSIONS[p].hint}</span>
              </span>
              {value === p && <Check size={16} className="shrink-0 text-grey-950" aria-hidden />}
            </button>
          ))}
        </>
      )}
    </Popover>
  )
}

function ToolRow({ tool, children, warn }: { tool: Tool; children: React.ReactNode; warn?: boolean }) {
  const { Icon } = tool
  return (
    <li className="flex flex-col gap-[10px] border-b border-solid border-rule py-[12px] last:border-b-0 @2xl:flex-row @2xl:flex-wrap @2xl:items-center @2xl:gap-x-[16px]">
      <div className="flex min-w-0 flex-1 items-center gap-[12px]">
        <span aria-hidden className="flex size-[36px] shrink-0 items-center justify-center rounded-[var(--radius-control)] bg-grey-50 text-grey-950">
          <Icon size={17} strokeWidth={1.6} />
        </span>
        <div className="flex min-w-0 flex-col">
          <span className="text-sm/[var(--leading-relaxed)] font-medium text-grey-950">{tool.name}</span>
          <span className="text-xs/[var(--leading-snug)] text-grey-500">{tool.does}</span>
        </div>
      </div>
      {children}
      {warn && (
        <p className="flex w-full items-start gap-[8px] rounded-[var(--radius-control)] bg-caution-tint px-[12px] py-[8px] text-xs/[var(--leading-snug)] text-caution">
          <TriangleAlert size={14} className="mt-[1px] shrink-0" aria-hidden />
          Buddy and your agents can send or change things in {tool.name} without asking you.
        </p>
      )}
    </li>
  )
}

/**
 * Account · Tool permissions. What Buddy and agents may do on this person's
 * behalf. One plain choice per tool, rather than a list of technical actions.
 * Apps come from Integrations; an app set to read only there can't offer changes.
 */
export function ToolsTab({ integrations, onToast, onConnect }: { integrations: Integration[]; onToast: (m: string) => void; onConnect: () => void }) {
  const { scope } = useScope()
  const [tools, setTools] = useState(initialTools)
  const [appPermissions, setAppPermissions] = useState(initialAppPermissions)
  const [fallback, setFallback] = useState<Permission>('changes')

  const apps: Tool[] = integrations.filter((i) => canUse(i, ME_ID)).map((i) => {
    const changes = i.access === 'write'
    const chosen = appPermissions[i.id] ?? fallback
    return {
      id: i.id,
      name: i.name,
      does: i.status === 'attention' ? 'Needs reconnecting in Integrations' : i.does,
      Icon: i.Icon,
      changes,
      permission: !changes && chosen === 'changes' ? 'allow' : chosen,
    }
  })

  const picker = (t: Tool, onPick: (p: Permission) => void) => (
    <PermissionPicker
      value={t.permission}
      options={optionsFor(t.changes)}
      label={`Permission for ${t.name}`}
      onPick={(permission) => {
        onPick(permission)
        onToast(`${t.name}: ${PERMISSIONS[permission].label}`)
      }}
    />
  )

  return (
    <div className="flex flex-col gap-[16px]">
      <p className="text-sm/[var(--leading-snug)] text-grey-600">Choose what Buddy and your agents can use when they work for you. These choices only affect your account.</p>

      <Card title="Built into Klax">
        <ul>
          {tools.map((t) => (
            <ToolRow key={t.id} tool={t}>
              {picker(t, (permission) => setTools((list) => list.map((x) => (x.id === t.id ? { ...x, permission } : x))))}
            </ToolRow>
          ))}
        </ul>
      </Card>

      <Card title="Connected apps" sub="Klax only sees what your account in each app can see." right={<button type="button" onClick={onConnect} className={outlineButton}>{scope === 'org' ? 'Connect more apps' : 'See more apps'}</button>}>
        {apps.length > 0 ? (
          <ul>
            {apps.map((t) => (
              <ToolRow key={t.id} tool={t} warn={t.changes && t.permission === 'allow'}>
                {picker(t, (permission) => setAppPermissions((map) => ({ ...map, [t.id]: permission })))}
              </ToolRow>
            ))}
          </ul>
        ) : (
          <p className="pt-[8px] pb-[12px] text-sm text-grey-500">No apps connected yet.</p>
        )}
      </Card>

      <Card title="New apps" sub="The starting permission when a new app is connected.">
        <ul>
          <li className="flex flex-col gap-[10px] pt-[8px] pb-[12px] @2xl:flex-row @2xl:items-center @2xl:justify-between">
            <span className="text-sm text-grey-950">Start new apps on</span>
            <PermissionPicker value={fallback} options={ALL} label="Starting permission for new apps" onPick={(p) => { setFallback(p); onToast(`New apps start on: ${PERMISSIONS[p].label}`) }} />
          </li>
        </ul>
      </Card>
    </div>
  )
}
