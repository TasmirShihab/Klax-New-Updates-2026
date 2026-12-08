import { useEffect, useRef, useState } from 'react'
import { Search, X } from 'lucide-react'

const STROKE = 1.6
const ring = 'outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-grey-900'

/** An icon in a page's toolbar, beside its tabs or title: search, filter, sort, view. */
export const toolButton = `relative flex size-[36px] shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-control)] text-grey-800 transition-colors hover:bg-grey-50 hover:text-grey-950 ${ring}`

/**
 * Search as an icon that opens into a field, as in Claude's lists. The cross or
 * Escape closes it, clears what was typed and hands focus back to the icon.
 * Used by Dashboards and Projects.
 */
export function SearchToggle({ label, placeholder, query, onQuery }: { label: string; placeholder: string; query: string; onQuery: (q: string) => void }) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLInputElement>(null)
  const icon = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (open) box.current?.focus()
  }, [open])
  const close = () => {
    onQuery('')
    setOpen(false)
    requestAnimationFrame(() => icon.current?.focus())
  }

  if (!open)
    return (
      <button ref={icon} type="button" onClick={() => setOpen(true)} aria-label={label} title="Search" className={toolButton}>
        <Search size={18} strokeWidth={STROKE} aria-hidden />
      </button>
    )
  return (
    <div className="mr-[4px] flex h-[40px] w-[min(320px,calc(100vw-180px))] min-w-0 items-center gap-[8px] rounded-[var(--radius-control)] border border-solid border-rule-strong bg-surface px-[12px] focus-within:border-grey-950">
      <Search size={16} strokeWidth={STROKE} aria-hidden className="shrink-0 text-grey-600" />
      <input
        ref={box}
        value={query}
        onChange={(e) => onQuery(e.target.value)}
        onKeyDown={(e) => e.key === 'Escape' && close()}
        placeholder={placeholder}
        aria-label={label}
        className="min-w-0 flex-1 bg-transparent text-sm text-grey-950 outline-none placeholder:text-grey-500"
      />
      <button type="button" onClick={close} aria-label="Close search" title="Close search" className={`-mr-[6px] flex size-[28px] shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-xs)] text-grey-600 transition-colors hover:bg-grey-50 hover:text-grey-950 ${ring}`}>
        <X size={16} strokeWidth={STROKE} aria-hidden />
      </button>
    </div>
  )
}
