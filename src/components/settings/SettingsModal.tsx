import { useEffect, useRef, type ReactNode } from 'react'
import { CreditCard, Gauge, UserRound, X } from 'lucide-react'
import type { SettingsSection } from './ProfileMenu'

export type NavGroup = {
  title?: string
  items: { id: SettingsSection; label: string; icon: typeof Gauge; badge?: number }[]
}

/** A member's Settings: their own account only. */
export const MEMBER_NAV: NavGroup[] = [
  {
    items: [
      { id: 'general', label: 'General', icon: UserRound },
      { id: 'usage', label: 'Usage', icon: Gauge },
      { id: 'billing', label: 'Billing', icon: CreditCard },
    ],
  },
]

/**
 * Settings, as a window over the app rather than a page in place of it —
 * Claude's pattern. The app keeps its two navigations; Settings brings its
 * own short section list and closes back to exactly where the user was.
 */
export function SettingsModal({
  section,
  groups = MEMBER_NAV,
  onSection,
  onClose,
  children,
}: {
  section: SettingsSection
  /** Admins get a second, Organisation group under their own account. */
  groups?: NavGroup[]
  onSection: (s: SettingsSection) => void
  onClose: () => void
  children: ReactNode
}) {
  const closeRef = useRef<HTMLButtonElement>(null)
  /** Focus the window, not its close button — a ring on ✕ reads as the default action. */
  const dialogRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    dialogRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div
      className="absolute inset-0 z-40 flex items-center justify-center bg-grey-950/30 p-[24px]"
      onPointerDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="Settings"
        className="outline-none grid h-[680px] max-h-full w-[1000px] grid-cols-[220px_minmax(0,1fr)] overflow-hidden rounded-[var(--radius-composer)] bg-surface shadow-[var(--shadow-lifted)]"
      >
        <nav aria-label="Settings sections" className="flex flex-col gap-[2px] border-r border-solid border-rule bg-canvas p-[16px]">
          <h2 className="px-[10px] pt-[6px] pb-[16px] text-[length:var(--text-lg)]/[var(--leading-snug)] font-medium text-grey-950">Settings</h2>
          {groups.map((group, gi) => (
            <div key={gi} className={`flex flex-col gap-[2px] ${gi ? 'mt-[16px] border-t border-solid border-rule pt-[16px]' : ''}`}>
              {group.title && <p className="px-[10px] pb-[6px] text-xs font-medium text-grey-500">{group.title}</p>}
              {group.items.map(({ id, label, icon: Glyph, badge }) => {
                const on = id === section
                return (
                  <button
                    key={id}
                    type="button"
                    aria-current={on ? 'page' : undefined}
                    onClick={() => onSection(id)}
                    className={`flex h-[38px] cursor-pointer items-center gap-[12px] rounded-[var(--radius-control)] px-[10px] text-sm transition-colors ${
                      on ? 'bg-surface-selected font-medium text-grey-950' : 'text-grey-600 hover:bg-grey-50 hover:text-grey-950'
                    }`}
                  >
                    <Glyph size={17} strokeWidth={1.6} aria-hidden className="shrink-0 text-grey-950" />
                    <span className="flex-1 text-left">{label}</span>
                    {badge ? (
                      <span className="figures min-w-[20px] rounded-[var(--radius-pill)] bg-grey-900 px-[6px] text-center text-xs/[20px] font-medium text-white">
                        {badge}
                      </span>
                    ) : null}
                  </button>
                )
              })}
            </div>
          ))}
        </nav>

        <div className="relative min-h-0 overflow-y-auto">
          <button
            ref={closeRef}
            type="button"
            aria-label="Close settings"
            onClick={onClose}
            className="absolute top-[16px] right-[16px] flex size-[32px] cursor-pointer items-center justify-center rounded-[var(--radius-pill)] text-grey-600 hover:bg-grey-100 hover:text-grey-950"
          >
            <X size={18} aria-hidden />
          </button>
          <div className="px-[40px] pt-[32px] pb-[40px]">{children}</div>
        </div>
      </div>
    </div>
  )
}
