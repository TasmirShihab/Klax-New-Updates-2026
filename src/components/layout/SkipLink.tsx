import { useI18n } from '../../i18n'

/**
 * First tab stop on the page: jumps past the sidebar to the prompt, which is
 * what someone came here to use. Invisible until focused — a skip link that is
 * always visible is a design decision nobody made, and one that is invisible
 * *when* focused is no skip link at all.
 *
 * Revealed on `:focus`, deliberately not `:focus-visible`: the latter does not
 * fire for programmatic focus, which would leave the link operable but unseen.
 */
export function SkipLink({ targetId }: { targetId: string }) {
  const { t } = useI18n()

  return (
    <a
      href={`#${targetId}`}
      className="skip-link"
    >
      {t('a11y.skipToMain')}
    </a>
  )
}
