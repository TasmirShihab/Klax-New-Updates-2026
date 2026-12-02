import { useEffect, useState } from 'react'
import { Home } from './pages/Home'
import { Login } from './pages/Login'
import { Onboarding } from './pages/onboarding/Onboarding'
import { Usage } from './pages/Usage'
import { SettingsPreview } from './pages/SettingsPreview'
import { AdminSettingsPreview } from './pages/AdminSettingsPreview'
import { AdminSettings } from './pages/settings/AdminSettings'
import { AgentChat } from './pages/agent/AgentChat'
import { BuddyProvider } from './components/buddy'
import { I18nProvider } from './i18n'
import { loadProfile, saveProfile, type Profile } from './lib/profile'

/**
 * While onboarding is being designed, the flow replays on every refresh: the
 * profile is held in memory only, so a reload always starts at Buddy's first
 * question. Flip this to `true` to restore the real first-run behaviour, where
 * a returning user goes straight to the app.
 */
const PERSIST_PROFILE = false

/**
 * Login goes to the dashboard (the agent chat screen), which opens on the
 * redesigned onboarding in Buddy's chat (Figma 8988:195261); skipping it lands
 * on home. Flip this to `false` for the older full-screen onboarding instead.
 */
const SKIP_ONBOARDING = true

/**
 * Login is hidden for now: the plain link (no #screen) opens straight on the
 * home page, with onboarding left unfinished to start from Buddy's chat or
 * Notifications. Flip this to `true` to bring the login screen back.
 */
const SHOW_LOGIN = false

export default function App() {
  const [profile, setProfile] = useState<Profile | null>(() =>
    PERSIST_PROFILE ? loadProfile() : null,
  )
  /**
   * Login gates onboarding, which gates the app. It is session state only —
   * there is no auth service behind `Login` yet, so a reload always returns to
   * the login screen rather than pretending to remember anyone.
   */
  const [authenticated, setAuthenticated] = useState(false)
  /**
   * True only for the visit that starts at login: that one opens on Buddy's
   * onboarding. Any other way into the dashboard (a refresh, a shared link,
   * coming back from Settings) opens on home with onboarding left unfinished,
   * to pick up from Buddy's chat or Notifications.
   */
  const [freshLogin, setFreshLogin] = useState(false)

  /* Screens are picked from the hash; re-render when it changes so the
     dashboard can open Settings and Settings' Back can return. */
  const [, setHash] = useState(window.location.hash)
  useEffect(() => {
    const onHash = () => {
      setHash(window.location.hash)
      setFreshLogin(false)
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  /* Login lands on the dashboard's address, so a refresh or a copied link
     opens home rather than the login screen again. replaceState fires no
     hashchange, so this visit keeps its onboarding. */
  function signIn() {
    if (SKIP_ONBOARDING) {
      window.history.replaceState(null, '', '#agent-chat')
      setFreshLogin(true)
    }
    setAuthenticated(true)
  }

  function complete(next: Profile) {
    if (PERSIST_PROFILE) saveProfile(next)
    setProfile(next)
  }

  /* Design preview for the Usage screen: open the app at `#usage`. There is
     no router or admin role yet; this goes when there is. */
  if (window.location.hash === '#agent-chat' || (!SHOW_LOGIN && !window.location.hash))
    return (
      <I18nProvider>
        <AgentChat startOnboarding={freshLogin} />
      </I18nProvider>
    )
  if (window.location.hash === '#settings') return <SettingsPreview />
  if (window.location.hash === '#admin-settings') return <AdminSettingsPreview />
  if (window.location.hash === '#admin' || /^#(admin|personal)\//.test(window.location.hash)) return <AdminSettings />
  if (window.location.hash === '#chat-limit')
    return (
      <I18nProvider>
        <BuddyProvider>
          <Home profile={{ name: 'James Carter', role: 'operations' }} outOfCredits />
        </BuddyProvider>
      </I18nProvider>
    )
  if (window.location.hash === '#usage')
    return (
      <I18nProvider>
        <Usage userName="James" />
      </I18nProvider>
    )

  return (
    <I18nProvider>
      <BuddyProvider>
        {!authenticated ? (
          <Login onAuthenticated={signIn} />
        ) : SKIP_ONBOARDING ? (
          <AgentChat startOnboarding />
        ) : profile ? (
          <Home profile={profile} />
        ) : (
          <Onboarding onComplete={complete} />
        )}
      </BuddyProvider>
    </I18nProvider>
  )
}
