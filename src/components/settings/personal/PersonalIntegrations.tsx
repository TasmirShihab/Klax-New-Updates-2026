import { useEffect, useState } from 'react'
import { WorkspaceSwitcher } from '../scope'
import { StatusTag, outlineButton } from '../account/parts'
import { canUse, isConnected, type Integration } from '../../../lib/integrations'
import { ME_ID } from '../../../lib/team'
import type { TeamState } from '../../../lib/useTeamState'

function AppIcon({ item }: { item: Integration }) {
  const { Icon } = item
  return (
    <span aria-hidden className="flex size-[40px] shrink-0 items-center justify-center rounded-[var(--radius-control)] bg-grey-50 text-grey-950">
      <Icon size={19} strokeWidth={1.6} />
    </span>
  )
}

/**
 * Integrations · one person. Their admin connects apps; here they see what they
 * can use, set how Buddy uses it, and ask for anything else.
 */
export function PersonalIntegrations({ team, onPermissions }: { team: TeamState; onPermissions: () => void }) {
  const [asked, setAsked] = useState<string[]>([])
  const [toast, setToast] = useState('')

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 4000)
    return () => clearTimeout(t)
  }, [toast])

  const yours = team.integrations.filter((i) => canUse(i, ME_ID))
  const others = team.integrations.filter((i) => !canUse(i, ME_ID))

  return (
    <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-[24px] px-[16px] pt-[32px] pb-[64px] md:px-[40px]">
      <header className="flex flex-wrap items-start justify-between gap-[16px]">
        <div className="flex min-w-0 flex-1 basis-[280px] flex-col gap-[4px]">
          <h1 className="text-[length:var(--text-title)]/[var(--leading-snug)] font-medium text-grey-950">Integrations</h1>
          <p className="text-sm/[var(--leading-snug)] text-grey-500">The apps Buddy and your agents can use for you. Your admin connects them.</p>
        </div>
        <WorkspaceSwitcher />
      </header>

      <section aria-labelledby="yours-h" className="flex flex-col gap-[12px]">
        <h2 id="yours-h" className="text-base/[var(--leading-snug)] font-medium text-grey-950">Your apps</h2>
        {yours.length > 0 ? (
          <ul className="rounded-[var(--radius-card)] border border-solid border-rule bg-surface">
            {yours.map((i) => {
              const broken = i.status === 'attention'
              return (
                <li key={i.id} className="flex flex-wrap items-center gap-x-[16px] gap-y-[10px] border-b border-solid border-rule p-[16px] last:border-b-0">
                  <div className="flex min-w-0 flex-1 basis-[200px] items-center gap-[14px]">
                    <AppIcon item={i} />
                    <div className="flex min-w-0 flex-col gap-[2px]">
                      <span className="flex flex-wrap items-center gap-x-[8px] gap-y-[2px] text-sm/[var(--leading-relaxed)] font-medium text-grey-950">
                        {i.name}
                        {broken ? <span className="rounded-[var(--radius-pill)] bg-caution-tint px-[8px] text-xs/[20px] font-medium text-caution">Not working</span> : <StatusTag on>Connected</StatusTag>}
                      </span>
                      <span className="text-xs/[var(--leading-snug)] text-grey-500">{broken ? 'Your admin needs to reconnect this' : `${i.access === 'read' ? 'Read only' : 'Read and change'} · ${i.does}`}</span>
                    </div>
                  </div>
                  <button type="button" aria-label={`Your permissions for ${i.name}`} onClick={onPermissions} className={outlineButton}>Your permissions</button>
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="rounded-[var(--radius-card)] border border-solid border-rule bg-surface px-[16px] py-[32px] text-center text-sm text-grey-600">Your admin hasn't given you any apps yet.</p>
        )}
      </section>

      {others.length > 0 && (
        <section aria-labelledby="more-h" className="flex flex-col gap-[12px]">
          <h2 id="more-h" className="text-base/[var(--leading-snug)] font-medium text-grey-950">Ask for more apps</h2>
          <div className="@container">
            <ul className="grid auto-rows-fr grid-cols-1 gap-[16px] @xl:grid-cols-2 @4xl:grid-cols-3">
              {others.map((i) => {
                const done = asked.includes(i.id)
                return (
                  <li key={i.id} className="flex flex-col gap-[14px] rounded-[var(--radius-card)] border border-solid border-rule bg-surface p-[16px]">
                    <div className="flex items-start justify-between gap-[12px]">
                      <AppIcon item={i} />
                      {done ? (
                        <span className="flex h-[38px] items-center text-sm text-grey-600">Asked</span>
                      ) : (
                        <button
                          type="button"
                          aria-label={`Ask your admin for ${i.name}`}
                          onClick={() => {
                            setAsked([...asked, i.id])
                            setToast(`We've told your admin you'd like ${i.name}`)
                          }}
                          className={outlineButton}
                        >
                          Ask admin
                        </button>
                      )}
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col gap-[2px]">
                      <h3 className="text-sm/[var(--leading-relaxed)] font-medium text-grey-950">{i.name}</h3>
                      <p className="text-sm/[var(--leading-snug)] text-grey-600">{i.does}</p>
                      {isConnected(i) && <p className="mt-auto pt-[6px] text-xs/[var(--leading-snug)] text-grey-500">Connected, but not shared with you</p>}
                    </div>
                  </li>
                )
              })}
            </ul>
          </div>
        </section>
      )}

      <div role="status" aria-live="polite" className="pointer-events-none fixed bottom-[24px] left-1/2 z-[60] w-max max-w-[calc(100vw-32px)] -translate-x-1/2">
        {toast && <p className="rounded-[var(--radius-pill)] bg-grey-950 px-[18px] py-[10px] text-sm text-white shadow-[var(--shadow-lifted)]">{toast}</p>}
      </div>
    </div>
  )
}
