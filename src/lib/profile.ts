/**
 * First-run profile. No backend exists yet, so onboarding answers persist to
 * localStorage; swap the two functions below for API calls when one lands.
 */
import type { RoleId } from './roles'

export type Profile = {
  name: string
  /** Stable id, not a translated label. */
  role: RoleId | ''
  /**
   * Tools the user says they work in — self-reported context, never an
   * integration list. Catalogue ids, plus anything typed into "Something else"
   * verbatim.
   */
  tools?: string[]
}

const KEY = 'klax.profile'

export function loadProfile(): Profile | null {
  try {
    const raw = window.localStorage.getItem(KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<Profile>
    if (!parsed.name) return null
    return {
      name: parsed.name,
      role: parsed.role ?? '',
      tools: Array.isArray(parsed.tools) ? parsed.tools : [],
    }
  } catch {
    return null
  }
}

export function saveProfile(profile: Profile) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(profile))
  } catch {
    // Storage can be unavailable (private mode, blocked site data). The flow
    // still works for this session; the user is simply asked again next time.
  }
}

export function clearProfile() {
  try {
    window.localStorage.removeItem(KEY)
  } catch {
    // ignore
  }
}

/** "Alex Smith" -> "Alex" — Buddy speaks to people by first name. */
export function firstName(name: string) {
  return name.trim().split(/\s+/)[0] ?? name
}
