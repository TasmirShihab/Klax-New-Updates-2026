import { createContext, useContext } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { Popover, menuItem } from './teams/Popover'
import { accountInfo } from '../../lib/account'
import { initials, workspace, type PlanPeriods } from '../../lib/team'

export type Scope = 'org' | 'personal'

export const ScopeContext = createContext<{ scope: Scope; setScope: (s: Scope) => void }>({ scope: 'org', setScope: () => {} })

export const useScope = () => useContext(ScopeContext)

/** How each plan is billed, for prices shown anywhere in Settings. */
export const PeriodsContext = createContext<PlanPeriods>({ starter: 'monthly', business: 'monthly', pro: 'monthly' })

export const usePeriods = () => useContext(PeriodsContext)

const OPTIONS: { id: Scope; name: string; hint: string }[] = [
  { id: 'org', name: workspace, hint: 'Manage your team, plans and billing' },
  { id: 'personal', name: accountInfo.name, hint: 'Your own usage, plan and credits' },
]

/**
 * Who these Settings pages are about: the organisation, or just you. It sits on
 * every page in the same place, so it's always clear which one you're looking at.
 */
export function WorkspaceSwitcher() {
  const { scope, setScope } = useScope()
  const current = OPTIONS.find((o) => o.id === scope)!

  return (
    <Popover
      width={316}
      align="right"
      className="shrink-0"
      trigger={({ open, toggle }) => (
        <button type="button" aria-expanded={open} aria-label={`Viewing ${current.name}. Switch view`} onClick={toggle} className="flex h-[40px] cursor-pointer items-center gap-[8px] rounded-[var(--radius-pill)] border border-solid border-rule bg-surface px-[16px] text-sm font-medium text-grey-900 hover:bg-grey-50">
          {current.name}
          <ChevronDown size={16} aria-hidden />
        </button>
      )}
    >
      {(close) => (
        <>
          {OPTIONS.map((o) => (
            <button
              key={o.id}
              type="button"
              aria-pressed={scope === o.id}
              onClick={() => {
                close()
                setScope(o.id)
              }}
              className={`${menuItem} py-[8px]`}
            >
              <span aria-hidden className="flex size-[32px] shrink-0 items-center justify-center rounded-[var(--radius-pill)] bg-grey-50 text-xs font-medium text-grey-950">{initials(o.name)}</span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-sm/[var(--leading-snug)] font-medium text-grey-950">{o.name}</span>
                <span className="text-xs/[var(--leading-snug)] text-grey-500">{o.hint}</span>
              </span>
              {scope === o.id && <Check size={16} className="shrink-0 text-grey-950" aria-hidden />}
            </button>
          ))}
        </>
      )}
    </Popover>
  )
}
