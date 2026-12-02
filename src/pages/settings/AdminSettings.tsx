import { useCallback, useMemo, useState } from 'react'
import { Account } from '../../components/settings/account/Account'
import { Billing } from '../../components/settings/billing/Billing'
import { Integrations } from '../../components/settings/integrations/Integrations'
import { PersonalIntegrations } from '../../components/settings/personal/PersonalIntegrations'
import { PersonalUsage } from '../../components/settings/personal/PersonalUsage'
import { RequestUpgradeDialog } from '../../components/settings/personal/RequestUpgradeDialog'
import { PeriodsContext, ScopeContext, type Scope } from '../../components/settings/scope'
import { ADMIN_PAGES, SettingsNav, type AdminPage } from '../../components/settings/SettingsNav'
import { Teams } from '../../components/settings/teams/Teams'
import { AdminUsage } from '../../components/settings/usage/AdminUsage'
import { limitState } from '../../lib/personalUsage'
import { ME_ID } from '../../lib/team'
import { useTeamState } from '../../lib/useTeamState'

const PERSONAL_PAGES: AdminPage[] = ['account', 'usage', 'integrations']
const pagesFor = (scope: Scope) => (scope === 'org' ? ADMIN_PAGES : ADMIN_PAGES.filter((p) => PERSONAL_PAGES.includes(p.id)))
const prefix = (scope: Scope) => (scope === 'org' ? '#admin' : '#personal')

function fromHash() {
  const scope: Scope = window.location.hash.startsWith('#personal') ? 'personal' : 'org'
  const page = pagesFor(scope).find((p) => `${prefix(scope)}/${p.id}` === window.location.hash)?.id ?? 'usage'
  return { scope, page }
}

/**
 * Settings, full screen. The Settings list takes the left column; the app's
 * icon rail is gone (the dashboard dropped it too), and Back returns there. The switcher on each page picks whose settings these are: the
 * organisation's, or this one person's. Preview at `#admin/<page>` and
 * `#personal/<page>` until there is a router.
 */
export function AdminSettings() {
  const [{ scope, page }, setView] = useState(fromHash)
  const [requestCount, setRequestCount] = useState(0)
  const team = useTeamState()

  const go = useCallback((nextScope: Scope, nextPage: AdminPage) => {
    const allowed = pagesFor(nextScope).some((p) => p.id === nextPage)
    const target = allowed ? nextPage : 'usage'
    setView({ scope: nextScope, page: target })
    window.history.replaceState(null, '', `${prefix(nextScope)}/${target}`)
    document.querySelector('main')?.scrollTo(0, 0)
  }, [])

  const setPage = (next: AdminPage) => go(scope, next)
  const scopeValue = useMemo(() => ({ scope, setScope: (s: Scope) => go(s, page) }), [scope, page, go])
  const me = team.people.find((p) => p.id === ME_ID)!
  const personal = scope === 'personal'

  return (
    <ScopeContext.Provider value={scopeValue}>
      <PeriodsContext.Provider value={team.periods}>
      <div className="relative flex h-dvh w-full overflow-hidden bg-canvas">
        <div className="flex min-w-0 flex-1 flex-col lg:flex-row">
          <SettingsNav page={page} pages={pagesFor(scope)} onPage={setPage} onBack={() => window.history.back()} requestCount={personal ? 0 : requestCount} />
          <main className="min-h-0 min-w-0 flex-1 overflow-y-auto">
            {/* Stay mounted so the request count and what the admin did survive moving between pages. */}
            <div className={page === 'account' ? '' : 'hidden'}>
              <Account team={team} onGoTo={setPage} />
            </div>
            <div className={!personal && page === 'teams' ? '' : 'hidden'}>
              <Teams team={team} onOpenRequests={setRequestCount} />
            </div>
            <div className={!personal && page === 'integrations' ? '' : 'hidden'}>
              <Integrations team={team} />
            </div>
            <div className={!personal && page === 'billing' ? '' : 'hidden'}>
              <Billing
                team={team}
                onGoToTeams={(tab) => {
                  team.setTab(tab)
                  setPage('teams')
                }}
              />
            </div>
            {personal && page === 'integrations' && (
              <PersonalIntegrations
                team={team}
                onPermissions={() => {
                  team.setAccountTab('tools')
                  setPage('account')
                }}
              />
            )}
            {page === 'usage' &&
              (personal ? (
                <PersonalUsage
                  team={team}
                  onReview={() => {
                    team.setTab('requests')
                    go('org', 'teams')
                  }}
                />
              ) : (
                <AdminUsage
                  people={team.people}
                  credits={{ mine: team.myCredits, seats: team.seats, free: team.free, pool: team.pool }}
                  personal={
                    <PersonalUsage
                      team={team}
                      embedded
                      onReview={() => {
                        team.setTab('requests')
                        setPage('teams')
                      }}
                    />
                  }
                  onOpenTeamsUsage={() => {
                    team.setTab('usage')
                    setPage('teams')
                  }}
                />
              ))}
          </main>
        </div>

        {team.requestOpen && (
          <RequestUpgradeDialog
            plan={me.plan}
            hasAccess={me.creditAccess}
            reason={team.myReason}
            prefer={limitState(me.plan, team.myCredits) === 'daily' ? 'credits' : 'upgrade'}
            onSend={team.sendRequest}
            onClose={() => team.setRequestOpen(false)}
          />
        )}
      </div>
      </PeriodsContext.Provider>
    </ScopeContext.Provider>
  )
}
