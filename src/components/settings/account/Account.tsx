import { WorkspaceSwitcher, useScope } from '../scope'
import { useEffect, useState } from 'react'
import { Tabs, type TabItem } from '../Tabs'
import { PersonalizationTab } from './PersonalizationTab'
import { ProfileTab } from './ProfileTab'
import { SecurityTab } from './SecurityTab'
import { ToolsTab } from './ToolsTab'
import { ModelsTab } from './ModelsTab'
import { SubscriptionTab } from './SubscriptionTab'
import type { AccountTab, TeamState } from '../../../lib/useTeamState'

const TABS: TabItem<AccountTab>[] = [
  { id: 'profile', label: 'Profile' },
  { id: 'security', label: 'Security' },
  { id: 'personalization', label: 'Personalization' },
  { id: 'tools', label: 'Tool permissions' },
]

/* Subscription and models are the admin's, for the whole organisation. */
const ADMIN_TABS: TabItem<AccountTab>[] = [...TABS, { id: 'subscription', label: 'Subscription' }, { id: 'models', label: 'Models' }]

/**
 * Admin Settings · Account. Everything about this one person, separate from the
 * workspace pages beside it. Tabs stay mounted so a half-finished edit survives
 * a look at another tab.
 */
export function Account({ team, onGoTo }: { team: TeamState; onGoTo: (page: 'teams' | 'billing' | 'integrations') => void }) {
  const { accountTab, setAccountTab: setTab } = team
  const { scope } = useScope()
  const tab = scope === 'personal' && (accountTab === 'models' || accountTab === 'subscription') ? 'profile' : accountTab
  const [toast, setToast] = useState('')

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 4000)
    return () => clearTimeout(t)
  }, [toast])

  return (
    <div className="mx-auto flex w-full max-w-[1120px] flex-col px-[16px] pt-[32px] pb-[64px] md:px-[40px]">
      <header className="flex flex-wrap items-start justify-between gap-[16px]">
        <div className="flex min-w-0 flex-1 basis-[280px] flex-col gap-[4px]">
          <h1 className="text-[length:var(--text-title)]/[var(--leading-snug)] font-medium text-grey-950">Account</h1>
          <p className="text-sm/[var(--leading-snug)] text-grey-500">Your profile, how you sign in, and how Buddy works with you.</p>
        </div>
        <WorkspaceSwitcher />
      </header>

      <div className="mt-[24px]">
        <Tabs label="Account" idPrefix="account-tab" tabs={scope === 'org' ? ADMIN_TABS : TABS} value={tab} onChange={setTab} />
      </div>

      <div className="pt-[24px]" role="tabpanel" aria-labelledby={`account-tab-${tab}`}>
        <div className={tab === 'profile' ? '' : 'hidden'}><ProfileTab team={team} onToast={setToast} onGoTo={onGoTo} /></div>
        <div className={tab === 'security' ? '' : 'hidden'}><SecurityTab onToast={setToast} /></div>
        <div className={tab === 'personalization' ? '' : 'hidden'}><PersonalizationTab onToast={setToast} /></div>
        <div className={tab === 'tools' ? '' : 'hidden'}><ToolsTab integrations={team.integrations} onToast={setToast} onConnect={() => onGoTo('integrations')} /></div>
        <div className={tab === 'subscription' ? '' : 'hidden'}><SubscriptionTab team={team} onToast={setToast} onGoToBilling={() => onGoTo('billing')} /></div>
        <div className={tab === 'models' ? '' : 'hidden'}><ModelsTab onToast={setToast} /></div>
      </div>

      <div role="status" aria-live="polite" className="pointer-events-none fixed bottom-[24px] left-1/2 z-[60] w-max max-w-[calc(100vw-32px)] -translate-x-1/2">
        {toast && <p className="rounded-[var(--radius-pill)] bg-grey-950 px-[18px] py-[10px] text-sm text-white shadow-[var(--shadow-lifted)]">{toast}</p>}
      </div>
    </div>
  )
}
