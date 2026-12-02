import { useI18n, type MessageKey } from '../../i18n'
import { LanguagePicker } from './LanguagePicker'
import { Icon, TintIcon } from '../ui/Icon'
import logo from '../../assets/img/logo-klax.svg'
import iconSidebarCollapse from '../../assets/icons/sidebar-collapse.svg'
import iconNewChat from '../../assets/icons/nav-new-chat.svg'
import iconNavSearch from '../../assets/icons/nav-search.svg'
import iconLibrary from '../../assets/icons/nav-library.svg'
import iconScheduled from '../../assets/icons/nav-scheduled.svg'
import iconConfigure from '../../assets/icons/nav-configure.svg'
import iconPlus from '../../assets/icons/nav-plus.svg'
import iconArrowRight from '../../assets/icons/arrow-right-01.svg'
import iconUserChevron from '../../assets/icons/user-chevron.svg'
import avatar from '../../assets/img/avatar-james.png'

const primaryNav: { key: MessageKey; icon: string }[] = [
  { key: 'nav.newChat', icon: iconNewChat },
  { key: 'nav.search', icon: iconNavSearch },
  { key: 'nav.library', icon: iconLibrary },
  { key: 'nav.scheduled', icon: iconScheduled },
  { key: 'nav.configure', icon: iconConfigure },
]

/**
 * One row of the nav.
 *
 * The list reads as a list, not as five equal shouts: an unselected row is a
 * muted label, and the row you are on is the only one carrying a fill and full
 * ink. `TintIcon` rather than `Icon` so the glyph takes the row's colour — the
 * mark and its word have to mute and darken together, or the icons float over
 * a greyed list at full strength.
 */
function NavItem({ label, icon, active = false }: { label: string; icon: string; active?: boolean }) {
  return (
    <button
      type="button"
      aria-current={active || undefined}
      className={`flex h-[38px] w-full cursor-pointer items-center gap-[12px] rounded-[var(--radius-control)] px-[10px] transition-colors duration-200 ${
        active
          ? 'bg-grey-100 text-grey-950'
          : 'text-grey-600 hover:bg-grey-50 hover:text-grey-950'
      }`}
    >
      <TintIcon src={icon} size={18} />
      <span
        className={`text-sm/[var(--leading-snug)] whitespace-nowrap ${
          active ? 'font-medium' : ''
        }`}
      >
        {label}
      </span>
    </button>
  )
}

/** Collapsible group header — "Projects", "Agents", "Recent". */
function SectionHeader({ label }: { label: string }) {
  return (
    <button
      type="button"
      className="flex w-full cursor-pointer items-center gap-[4px] rounded-[var(--radius-xs)] px-[8px] pt-[14px] pb-[6px] text-left"
    >
      <span className="text-xs/[var(--leading-snug)] font-medium whitespace-nowrap text-grey-500">
        {label}
      </span>
      <span className="flex size-[16px] shrink-0 rotate-90 items-center justify-center">
        <Icon src={iconArrowRight} size={16} />
      </span>
    </button>
  )
}

export function LeftNav({
  userName,
  current = 'nav.newChat',
}: {
  userName: string
  /** The row the user is standing on; null on screens the list does not name. */
  current?: MessageKey | null
}) {
  const { t } = useI18n()

  return (
    <aside className="flex h-full w-full shrink-0 flex-col gap-[24px] overflow-hidden border-r border-solid border-rule bg-canvas px-[12px] py-[16px]">
      <div className="flex h-full flex-col justify-between">
        {/* Brand + primary navigation */}
        <div className="flex flex-col gap-[20px]">
          {/* Mark and the one control that acts on the panel itself. The
              header used to carry a search button too, which the list states
              again a row below — the same action twice, once without a word. */}
          <div className="flex items-center justify-between px-[10px]">
            <img src={logo} alt="Klax" width={70} height={32} className="h-[32.451px] w-[70px]" />
            <button
              type="button"
              aria-label={t('nav.collapseSidebar')}
              className="flex size-[32px] cursor-pointer items-center justify-center rounded-[var(--radius-control)] text-grey-600 transition-colors hover:bg-grey-100 hover:text-grey-950"
            >
              <TintIcon src={iconSidebarCollapse} size={20} />
            </button>
          </div>

          <nav aria-label={t('nav.landmark')} className="flex flex-col gap-[8px]">
            <div className="flex flex-col gap-[2px]">
              {primaryNav.map((item) => (
                <NavItem
                  key={item.key}
                  label={t(item.key)}
                  icon={item.icon}
                  /* There is no router yet; when there is, `current` reads
                     from it. */
                  active={item.key === current}
                />
              ))}
            </div>

            <div className="flex flex-col">
              <SectionHeader label={t('nav.projects')} />
              <NavItem label={t('nav.addNew')} icon={iconPlus} />
            </div>
          </nav>
        </div>

        {/* Language + account. The rule sits above the whole block rather than
            on the account button, so it reads as the foot of the panel instead
            of an edge belonging to one control. */}
        <div className="flex flex-col gap-[4px] border-t border-solid border-rule pt-[12px]">
          <LanguagePicker />

          <button
            type="button"
            className="flex h-[44px] w-full cursor-pointer items-center justify-between gap-[8px] rounded-[var(--radius-control)] px-[10px] text-grey-600 transition-colors duration-200 hover:bg-grey-50 hover:text-grey-950"
          >
            <span className="flex min-w-0 items-center gap-[10px]">
              <img
                src={avatar}
                alt=""
                width={28}
                height={28}
                decoding="async"
                className="size-[26px] shrink-0 rounded-[var(--radius-xs)] object-cover"
              />
              {/* Truncates: a display name is user data of unknown length, and
                  the panel does not widen for it. */}
              <span className="min-w-0 truncate text-sm/[var(--leading-snug)] font-medium text-grey-950">
                {userName}
              </span>
            </span>
            <TintIcon src={iconUserChevron} size={20} />
          </button>
        </div>
      </div>
    </aside>
  )
}
