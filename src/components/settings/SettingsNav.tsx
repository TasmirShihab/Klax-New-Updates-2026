import { ArrowLeft, Blocks, CreditCard, Gauge, UserRound, Users } from 'lucide-react'

export type AdminPage = 'account' | 'usage' | 'teams' | 'integrations' | 'billing'

export const ADMIN_PAGES: { id: AdminPage; label: string; icon: typeof Gauge }[] = [
  { id: 'account', label: 'Account', icon: UserRound },
  { id: 'usage', label: 'Usage', icon: Gauge },
  { id: 'teams', label: 'Teams', icon: Users },
  { id: 'integrations', label: 'Integrations', icon: Blocks },
  { id: 'billing', label: 'Plans & Billing', icon: CreditCard },
]

/**
 * Settings takes the place of the agents panel. On a laptop it is a column; on a
 * narrower window the same list becomes one row above the page, so nothing is hidden.
 */
export function SettingsNav({
  page,
  onPage,
  onBack,
  requestCount = 0,
  pages = ADMIN_PAGES,
}: {
  page: AdminPage
  onPage: (p: AdminPage) => void
  onBack: () => void
  /** People waiting on an answer; shown on Teams, where the Requests tab lives. */
  requestCount?: number
  pages?: typeof ADMIN_PAGES
}) {
  return (
    <nav
      aria-label="Settings"
      className="flex shrink-0 items-center gap-[8px] overflow-x-auto [scrollbar-width:none] border-b border-solid border-rule bg-canvas px-[16px] py-[12px] lg:w-[248px] lg:flex-col lg:items-stretch lg:gap-[2px] lg:overflow-visible lg:border-r lg:border-b-0 lg:px-[12px] lg:py-[16px]"
    >
      <button
        type="button"
        onClick={onBack}
        className="flex h-[38px] shrink-0 cursor-pointer items-center gap-[10px] rounded-[var(--radius-control)] px-[10px] text-sm text-grey-600 transition-colors hover:bg-grey-50 hover:text-grey-950"
      >
        <ArrowLeft size={18} strokeWidth={1.6} aria-hidden />
        Back
      </button>
      <h2 className="hidden px-[10px] pt-[16px] pb-[10px] text-[length:var(--text-lg)]/[var(--leading-snug)] font-medium text-grey-950 lg:block">
        Settings
      </h2>
      {pages.map(({ id, label, icon: Glyph }) => {
        const on = id === page
        return (
          <button
            key={id}
            type="button"
            aria-current={on ? 'page' : undefined}
            onClick={() => onPage(id)}
            className={`flex h-[38px] shrink-0 cursor-pointer items-center gap-[12px] rounded-[var(--radius-control)] px-[10px] text-sm whitespace-nowrap transition-colors ${
              on ? 'bg-surface-selected font-medium text-grey-950' : 'text-grey-600 hover:bg-grey-50 hover:text-grey-950'
            }`}
          >
            <Glyph size={18} strokeWidth={1.6} aria-hidden className="shrink-0 text-grey-950" />
            <span className="lg:flex-1 lg:text-left">{label}</span>
            {id === 'teams' && requestCount > 0 && (
              <span className="figures min-w-[20px] rounded-[var(--radius-pill)] bg-grey-900 px-[6px] text-center text-xs/[20px] font-medium text-white">
                {requestCount}
                <span className="sr-only"> requests waiting</span>
              </span>
            )}
          </button>
        )
      })}
    </nav>
  )
}
