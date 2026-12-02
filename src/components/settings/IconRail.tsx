import type { RefObject } from 'react'
import { BookOpen, ChevronDown, Database, Home, Settings, SquarePlus } from 'lucide-react'
import { Icon } from '../ui/Icon'
import flagUs from '../../assets/icons/flag-us.svg'
import avatar from '../../assets/img/avatar-james.png'

type RailItem = 'home' | 'settings'

const ITEMS = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'create', label: 'Create agent', icon: SquarePlus },
  { id: 'library', label: 'Library', icon: BookOpen },
  { id: 'knowledge', label: 'Knowledge base', icon: Database },
  { id: 'settings', label: 'Settings', icon: Settings },
] as const

/**
 * The app's own navigation and the account at its foot. It stays on screen
 * everywhere, Settings included, so moving into Settings changes the panel
 * beside it rather than the whole app.
 */
export function IconRail({
  active,
  avatarRef,
  menuOpen = false,
  onAvatar,
  onSettings,
  className = '',
}: {
  active: RailItem
  avatarRef?: RefObject<HTMLButtonElement | null>
  menuOpen?: boolean
  onAvatar?: () => void
  onSettings?: () => void
  className?: string
}) {
  return (
    <nav aria-label="App" className={`flex flex-col items-center justify-between border-r border-solid border-rule bg-canvas py-[14px] ${className}`}>
      <div className="flex flex-col items-center gap-[8px]">
        {ITEMS.map(({ id, label, icon: Glyph }) => (
          <button
            key={id}
            type="button"
            aria-label={label}
            aria-current={id === active ? 'page' : undefined}
            title={label}
            onClick={id === 'settings' ? onSettings : undefined}
            className={`flex size-[38px] cursor-pointer items-center justify-center rounded-[var(--radius-control)] transition-colors ${
              id === active ? 'bg-surface-selected text-grey-950' : 'text-grey-950 hover:bg-grey-50 hover:text-grey-950'
            }`}
          >
            <Glyph size={19} strokeWidth={1.6} aria-hidden />
          </button>
        ))}
      </div>
      <div className="flex flex-col items-center gap-[12px]">
        <span className="flex items-center gap-[2px] text-grey-600">
          <Icon src={flagUs} size={16} />
          <ChevronDown size={12} aria-hidden />
        </span>
        <button
          ref={avatarRef}
          type="button"
          aria-label="Account menu"
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          onClick={onAvatar}
          className={`flex size-[40px] cursor-pointer items-center justify-center rounded-[var(--radius-pill)] bg-grey-100 p-[3px] transition-shadow ${
            menuOpen ? 'ring-2 ring-grey-900' : 'hover:ring-2 hover:ring-grey-200'
          }`}
        >
          <img src={avatar} alt="" className="size-full rounded-[var(--radius-pill)] object-cover" />
        </button>
      </div>
    </nav>
  )
}
