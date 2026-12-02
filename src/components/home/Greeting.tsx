import { useI18n } from '../../i18n'

/**
 * Time-of-day greeting headline. Text only — Buddy's face is not repeated
 * here, because Buddy is already on screen as the floating character.
 *
 * Set in the one grotesque at display size with tight tracking: a board's
 * authority comes from weight and scale, never from a second typeface.
 */
export function Greeting({ name }: { name: string }) {
  const { t } = useI18n()
  const hour = new Date().getHours()
  const partOfDay = hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening'

  return (
    <h1 className="display text-balance whitespace-nowrap text-grey-950">
      {t(`greeting.${partOfDay}`, { name })}
    </h1>
  )
}
