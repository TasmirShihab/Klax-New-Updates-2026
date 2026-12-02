import { useRef, useState } from 'react'
import { DashboardShell } from '../components/settings/DashboardShell'
import { ProfileMenu, type SettingsSection } from '../components/settings/ProfileMenu'
import { SettingsModal } from '../components/settings/SettingsModal'
import { UsageSection, type RequestStatus } from '../components/settings/UsageSection'
import { RequestDialog, type RequestKind } from '../components/settings/RequestDialog'
import { GeneralSection } from '../components/settings/GeneralSection'
import { BillingSection } from '../components/settings/BillingSection'
import { PLANS, member, type PlanId } from '../lib/plans'

type PreviewState = 'dashboard' | 'menu' | 'general' | 'billing' | 'usage' | 'limit' | 'request' | 'sent' | 'pending' | 'approved'

const STATES: { id: PreviewState; label: string }[] = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'menu', label: 'Menu' },
  { id: 'general', label: 'General' },
  { id: 'billing', label: 'Billing' },
  { id: 'usage', label: 'Usage' },
  { id: 'limit', label: 'Limit reached' },
  { id: 'request', label: 'Request' },
  { id: 'sent', label: 'Sent' },
  { id: 'pending', label: 'Pending' },
  { id: 'approved', label: 'Approved' },
]

/**
 * Design preview for Settings, member flow. The switcher in the corner jumps
 * between the states under review; everything is also reachable by clicking
 * through, avatar first.
 */
export function SettingsPreview() {
  const avatarRef = useRef<HTMLButtonElement>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [section, setSection] = useState<SettingsSection | null>('usage')
  const [limitReached, setLimitReached] = useState(false)
  /** The request pop-up: closed, asking, or confirming it went. */
  const [dialog, setDialog] = useState<null | { kind: RequestKind; sent: boolean; target?: PlanId }>(null)
  const [request, setRequest] = useState<RequestStatus>('none')
  const [requestKind, setRequestKind] = useState<RequestKind>('credits')

  const current: PreviewState = menuOpen
    ? 'menu'
    : section === null
      ? 'dashboard'
      : dialog
        ? dialog.sent ? 'sent' : 'request'
        : section === 'general' || section === 'billing'
          ? section
        : request === 'pending'
          ? 'pending'
          : request === 'approved'
            ? 'approved'
            : limitReached ? 'limit' : 'usage'

  function show(state: PreviewState) {
    setMenuOpen(state === 'menu')
    setSection(state === 'dashboard' || state === 'menu' ? null : state === 'general' || state === 'billing' ? state : 'usage')
    setLimitReached(['limit', 'request', 'sent', 'pending', 'approved'].includes(state))
    setDialog(state === 'request' ? { kind: 'credits', sent: false } : state === 'sent' ? { kind: 'credits', sent: true } : null)
    setRequest(state === 'pending' || state === 'sent' ? 'pending' : state === 'approved' ? 'approved' : 'none')
  }

  function closeMenu() {
    setMenuOpen(false)
    avatarRef.current?.focus()
  }

  return (
    <DashboardShell
      firstName={member.firstName}
      avatarRef={avatarRef}
      menuOpen={menuOpen}
      onAvatar={() => setMenuOpen((open) => !open)}
      onSettings={() => setSection('general')}
    >
      {menuOpen && (
        <ProfileMenu
          name={member.name}
          email={member.email}
          org={member.org}
          planName={PLANS[member.plan].name}
          onClose={closeMenu}
          onOpen={(s) => {
            setMenuOpen(false)
            setSection(s)
          }}
        />
      )}

      {section && (
        <SettingsModal section={section} onSection={setSection} onClose={() => setSection(null)}>
          {section === 'usage' ? (
            <UsageSection
              limitReached={limitReached}
              request={request}
              requestKind={requestKind}
              onRequest={() => setDialog({ kind: 'credits', sent: false })}
              onUpgrade={() => setDialog({ kind: 'upgrade', sent: false })}
              onCancelRequest={() => setRequest('none')}
            />
          ) : section === 'general' ? (
            <GeneralSection />
          ) : (
            <BillingSection
              pending={request === 'pending'}
              onRequestPlan={(target) => setDialog({ kind: 'upgrade', sent: false, target })}
            />
          )}
        </SettingsModal>
      )}

      {dialog && (
        <RequestDialog
          key={`${dialog.kind}-${dialog.target ?? ''}`}
          sent={dialog.sent}
          initialKind={dialog.kind}
          initialTarget={dialog.target}
          onSend={(kind) => {
            setDialog({ kind, sent: true })
            setRequestKind(kind)
            setRequest('pending')
          }}
          onClose={() => setDialog(null)}
        />
      )}

      {/* Review aid, not product UI. */}
      <div role="group" aria-label="Design preview state" className="absolute right-[16px] bottom-[16px] z-[60] flex gap-[4px] rounded-[var(--radius-pill)] border border-solid border-rule bg-surface p-[4px] shadow-[var(--shadow-lifted)]">
        {STATES.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            aria-pressed={current === id}
            onClick={() => show(id)}
            className={`h-[30px] cursor-pointer rounded-[var(--radius-pill)] px-[12px] text-xs font-medium ${
              current === id ? 'bg-grey-900 text-white' : 'text-grey-600 hover:text-grey-950'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
    </DashboardShell>
  )
}
