import { useI18n } from '../../i18n'
import { IconButton } from '../ui/IconButton'
import iconAddUser from '../../assets/icons/topbar-add-user.svg'
import iconAvatar from '../../assets/icons/topbar-avatar.svg'

export function TopBarActions() {
  const { t } = useI18n()

  return (
    <div className="absolute top-[16px] right-[16px] flex items-center justify-end gap-[12px]">
      <IconButton icon={iconAddUser} label={t('topBar.invite')} variant="outline" />
      <IconButton icon={iconAvatar} label={t('topBar.account')} variant="brand" />
    </div>
  )
}
