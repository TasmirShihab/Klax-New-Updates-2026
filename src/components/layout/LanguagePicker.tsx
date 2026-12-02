import { LOCALES, useI18n, type LocaleCode } from '../../i18n'
import { Icon } from '../ui/Icon'
import iconChevronDown from '../../assets/icons/chevron-down-16.svg'

/**
 * The language control. It is built from the locales the product actually
 * ships, so it can never advertise a language that does not exist — a native
 * `<select>` because that is what a language switcher is, and it gets the
 * platform's keyboard and screen-reader behaviour for free.
 *
 * Two variants of the same control rather than two controls: `nav` is the
 * labelled row in the sidebar, `bare` is the corner affordance on screens that
 * have no sidebar to label it. The select, the locale list and the
 * accessible name are shared, so a language can never appear in one and not
 * the other.
 */
export function LanguagePicker({ variant = 'nav' }: { variant?: 'nav' | 'bare' }) {
  const { locale, setLocale, t } = useI18n()
  const current = LOCALES.find((entry) => entry.code === locale) ?? LOCALES[0]

  return (
    <div
      className={
        variant === 'nav'
          ? 'flex w-full items-center justify-between px-[8px]'
          : 'flex items-center'
      }
    >
      {variant === 'nav' ? (
        <span className="text-sm/[var(--leading-snug)] whitespace-nowrap text-grey-500">
          {t('nav.language')}
        </span>
      ) : null}

      <div className="relative flex min-h-[32px] items-center gap-[8px]">
        {current.flag ? (
          <img
            src={current.flag}
            alt=""
            width={16}
            height={12}
            className="h-[12px] w-[16px] shrink-0 bg-white"
          />
        ) : null}
        <span
          aria-hidden
          className={`text-sm/[var(--leading-snug)] font-medium whitespace-nowrap ${
            variant === 'nav' ? 'text-grey-900' : 'text-[var(--color-buddy-quiet)]'
          }`}
        >
          {current.short}
        </span>
        <Icon src={iconChevronDown} size={16} />

        {/* The real control sits on top, invisible but fully operable. */}
        <select
          aria-label={t('nav.chooseLanguage')}
          value={locale}
          onChange={(event) => setLocale(event.target.value as LocaleCode)}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        >
          {LOCALES.map((entry) => (
            <option key={entry.code} value={entry.code}>
              {entry.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}
