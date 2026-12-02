import type { KeyboardEvent } from 'react'

export type TabItem<T extends string> = { id: T; label: string; count?: number; urgent?: boolean }

/** The underlined tabs used across Settings. Arrow keys move between them. */
export function Tabs<T extends string>({ label, tabs, value, onChange, idPrefix, className = 'gap-[28px]' }: { label: string; tabs: TabItem<T>[]; value: T; onChange: (id: T) => void; idPrefix: string; className?: string }) {
  function onKey(e: KeyboardEvent) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
    const i = tabs.findIndex((t) => t.id === value)
    const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length].id
    onChange(next)
    document.getElementById(`${idPrefix}-${next}`)?.focus()
  }

  return (
    <div role="tablist" aria-label={label} onKeyDown={onKey} className={`flex ${className} overflow-x-auto [scrollbar-width:none] border-b border-solid border-rule`}>
      {tabs.map((t) => {
        const on = t.id === value
        return (
          <button
            key={t.id}
            id={`${idPrefix}-${t.id}`}
            type="button"
            role="tab"
            aria-selected={on}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(t.id)}
            className={`-mb-px flex h-[44px] shrink-0 cursor-pointer items-center gap-[6px] border-0 border-b-2 border-solid text-sm whitespace-nowrap transition-colors ${
              on ? 'border-grey-950 font-medium text-grey-950' : 'border-transparent text-grey-600 hover:text-grey-950'
            }`}
          >
            {t.label}
            {t.urgent && t.count ? (
              <span className="figures min-w-[20px] rounded-[var(--radius-pill)] bg-grey-900 px-[6px] text-center text-xs/[20px] font-medium text-white">{t.count}</span>
            ) : t.count !== undefined && !t.urgent ? (
              <span className="figures text-xs text-grey-500">{t.count}</span>
            ) : null}
          </button>
        )
      })}
    </div>
  )
}
