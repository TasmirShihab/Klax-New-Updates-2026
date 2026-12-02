import { useEffect, useRef } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Building2, ChevronRight, CircleHelp, CreditCard, Gauge, Globe, LogOut, Settings } from 'lucide-react'
import avatar from '../../assets/img/avatar-james.png'

/** "Manage organisation" is hidden for now; flip to `true` to bring it back. */
const SHOW_MANAGE_ORG = false

export type SettingsSection =
  | 'general'
  | 'usage'
  | 'billing'
  | 'overview'
  | 'requests'
  | 'people'
  | 'packages'
  | 'org-billing'

/**
 * The account menu that opens from the avatar: at the foot of the icon rail
 * on the settings previews, at the top right of the agent chat (dashboard).
 * Same job as Claude's: who you are, where your settings live, and the way
 * out. Picking Settings, Usage or Billing opens the Settings window on that
 * section.
 */
export function ProfileMenu({
  name,
  email,
  org,
  planName,
  admin,
  places,
  className = 'bottom-[16px] left-[68px]',
  onOpen,
  onClose,
}: {
  /** App destinations for screens that have no icon rail, in titled groups. */
  places?: { title: string; items: { label: string; icon: LucideIcon; onSelect: () => void }[] }[]
  /** Where the menu sits; defaults to rising from the rail's avatar. */
  className?: string
  /** Admins see their role and a way into the organisation, with waiting requests. */
  admin?: { requests: number }
  name: string
  email: string
  org: string
  planName: string
  onOpen: (section: SettingsSection) => void
  onClose: () => void
}) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    ref.current?.querySelector<HTMLButtonElement>('[role=menuitem]')?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    const onDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement
      if (!ref.current?.contains(target) && !target.closest('[aria-haspopup=menu]')) onClose()
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('pointerdown', onDown)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointerdown', onDown)
    }
  }, [onClose])

  const item = (label: string, Glyph: LucideIcon, onClick: () => void, trailing?: string) => (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className="flex h-[38px] w-full cursor-pointer items-center gap-[12px] rounded-[var(--radius-control)] px-[10px] text-left text-sm text-grey-900 outline-none hover:bg-grey-50 focus-visible:bg-grey-50"
    >
      <Glyph size={17} strokeWidth={1.6} className="text-grey-600" aria-hidden />
      <span className="flex-1">{label}</span>
      {trailing && <span className="flex items-center gap-[2px] text-xs text-grey-500">{trailing}<ChevronRight size={14} aria-hidden /></span>}
    </button>
  )

  /** Small group label; only used when the menu carries places, to tell the groups apart. */
  const heading = (title: string) => (
    <p aria-hidden className="px-[10px] pt-[4px] pb-[2px] text-xs text-grey-500">
      {title}
    </p>
  )

  return (
    <div
      ref={ref}
      role="menu"
      aria-label="Account"
      className={`absolute ${className} z-30 max-h-[calc(100dvh-24px)] w-[288px] overflow-y-auto [scrollbar-width:thin] rounded-[var(--radius-card)] border border-solid border-rule bg-surface p-[6px] shadow-[var(--shadow-lifted)]`}
    >
      {/* Who you are, and which package your admin has given you. */}
      <div className="flex items-center gap-[12px] px-[10px] pt-[10px] pb-[12px]">
        <img src={avatar} alt="" className="size-[36px] rounded-[var(--radius-pill)] object-cover" />
        <div className="flex min-w-0 flex-col">
          <span className="truncate text-sm font-medium text-grey-950">{name}</span>
          <span className="truncate text-xs text-grey-500">{email}</span>
        </div>
      </div>
      <div className="mx-[10px] mb-[6px] flex items-center justify-between rounded-[var(--radius-control)] bg-grey-50 px-[10px] py-[8px] text-xs">
        <span className="text-grey-600">{org}</span>
        <span className="rounded-[var(--radius-pill)] border border-solid border-rule bg-surface px-[8px] py-[1px] font-medium text-grey-900">
          {admin ? 'Admin' : planName}
        </span>
      </div>

      {places?.map((group) => (
        <div key={group.title} role="group" aria-label={group.title} className="border-t border-solid border-rule py-[6px]">
          {heading(group.title)}
          {group.items.map((p) => (
            <div key={p.label}>{item(p.label, p.icon, p.onSelect)}</div>
          ))}
        </div>
      ))}

      {SHOW_MANAGE_ORG && admin && (
        <div className="border-t border-solid border-rule py-[6px]">
          <button
            type="button"
            role="menuitem"
            onClick={() => onOpen('overview')}
            className="flex h-[38px] w-full cursor-pointer items-center gap-[12px] rounded-[var(--radius-control)] px-[10px] text-left text-sm font-medium text-grey-950 outline-none hover:bg-grey-50 focus-visible:bg-grey-50"
          >
            <Building2 size={17} strokeWidth={1.6} className="text-grey-900" aria-hidden />
            <span className="flex-1">Manage organisation</span>
            {admin.requests > 0 && (
              <span
                aria-label={`${admin.requests} ${admin.requests === 1 ? 'request' : 'requests'} waiting`}
                className="figures min-w-[20px] rounded-[var(--radius-pill)] bg-grey-900 px-[6px] text-center text-xs/[20px] font-medium text-white"
              >
                {admin.requests}
              </span>
            )}
          </button>
        </div>
      )}
      <div role="group" aria-label="Account" className="border-t border-solid border-rule py-[6px]">
        {places && heading('Account')}
        {item('Settings', Settings, () => onOpen('general'))}
        {item('Usage', Gauge, () => onOpen('usage'))}
        {item('Billing', CreditCard, () => onOpen('billing'))}
      </div>
      <div className="border-t border-solid border-rule py-[6px]">
        {item('Language', Globe, () => {}, 'English')}
        {item('Get help', CircleHelp, () => {})}
      </div>
      <div className="border-t border-solid border-rule pt-[6px]">
        {item('Log out', LogOut, () => {})}
      </div>
    </div>
  )
}
