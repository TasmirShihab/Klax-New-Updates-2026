import { FolderOpenDot } from 'lucide-react'
import { useI18n } from '../../i18n'
import { TintIcon } from '../ui/Icon'
import iconArrowDown from '../../assets/icons/arrow-down-01.svg'

/**
 * Where the work lands. It sits under the prompt rather than inside it,
 * because it is a standing condition of the session, not part of the sentence
 * the user is writing.
 */
export function ScopeChip({
  project,
  onChange,
}: {
  project: string
  onChange?: () => void
}) {
  const { t } = useI18n()

  return (
    <button
      type="button"
      onClick={onChange}
      title={t('composer.scopeChange')}
      className="flex h-[32px] cursor-pointer items-center gap-[6px] rounded-[var(--radius-pill)] px-[10px] text-grey-500 transition-colors duration-200 hover:bg-grey-50 hover:text-grey-950"
    >
      <FolderOpenDot size={16} strokeWidth={1.6} aria-hidden />
      <span className="max-w-[220px] truncate text-sm/[var(--leading-snug)]">
        {t('composer.scope', { project })}
      </span>
      <TintIcon src={iconArrowDown} size={14} />
    </button>
  )
}
