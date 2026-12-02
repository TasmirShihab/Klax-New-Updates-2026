import type { KeyboardEvent } from 'react'

export type PillTab<T extends string> = { id: T; label: string; count?: number; /** The count waits on the user: solid, not grey. */ urgent?: boolean }

const ring = 'outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-grey-900'

/**
 * Tabs inside a panel: the chosen one sits on a soft grey. Used by the agent
 * panel, chat history and notifications. `fill` spreads them evenly across the
 * panel; otherwise they keep together in the middle. Arrow keys move between
 * them; the tab panel is labelled by `${idPrefix}-${id}`.
 */
export function PillTabs<T extends string>({ label, tabs, value, onChange, idPrefix, panelId, fill = false }: { label: string; tabs: PillTab<T>[]; value: T; onChange: (id: T) => void; idPrefix: string; panelId?: string; fill?: boolean }) {
  function onKey(e: KeyboardEvent) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
    const i = tabs.findIndex((t) => t.id === value)
    const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length].id
    onChange(next)
    document.getElementById(`${idPrefix}-${next}`)?.focus()
  }

  return (
    <div role="tablist" aria-label={label} onKeyDown={onKey} className={`flex items-center ${fill ? 'w-full gap-[2px]' : 'justify-center gap-[4px]'}`}>
      {tabs.map((t) => {
        const on = t.id === value
        return (
          <button
            key={t.id}
            id={`${idPrefix}-${t.id}`}
            type="button"
            role="tab"
            aria-selected={on}
            aria-controls={panelId}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(t.id)}
            className={`flex h-[34px] cursor-pointer items-center justify-center gap-[6px] rounded-[var(--radius-control)] text-sm whitespace-nowrap transition-colors ${fill ? 'flex-auto px-[6px]' : 'px-[12px]'} ${on ? 'bg-surface-selected font-medium text-grey-950' : 'text-grey-600 hover:bg-grey-50 hover:text-grey-950'} ${ring}`}
          >
            {t.label}
            {t.count === undefined ? null : t.urgent ? (
              t.count > 0 && <span className="figures min-w-[20px] rounded-[var(--radius-pill)] bg-grey-950 px-[6px] text-center text-xs/[20px] font-medium text-white">{t.count}</span>
            ) : (
              <span className="figures text-xs font-normal text-grey-600">{t.count}</span>
            )}
          </button>
        )
      })}
    </div>
  )
}
