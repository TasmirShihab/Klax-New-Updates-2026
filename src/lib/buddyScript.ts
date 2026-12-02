import { firstName, type Profile } from './profile'
import type { RoleId } from './roles'
import type { MessageKey } from '../i18n'

type Translate = (key: MessageKey, vars?: Record<string, string | number>) => string

/** One conversational beat from Buddy. */
export type BuddyBeat = {
  id: string
  /** What Buddy says. Written as speech, not as UI labels. */
  text: string
  /** Optional agent Buddy is offering to build. */
  agent?: { name: string; action: string }
}

const AGENTS_PER_ROLE = 3

/**
 * Buddy's opening conversation on the home screen: introduce itself, say what
 * it noticed about the person's team, then offer agents one at a time.
 *
 * Every line comes from the message catalogue, including the per-team
 * suggestions, so Buddy's whole voice is translatable. A role with no
 * suggestions of its own falls back to the generic set.
 */
export function buildBuddyScript(profile: Profile, t: Translate): BuddyBeat[] {
  const name = firstName(profile.name)
  const role: RoleId = profile.role || 'other'

  const agents = Array.from({ length: AGENTS_PER_ROLE }, (_, index) => ({
    id: `agent-${index}`,
    text: t(`buddyRoles.${role}.agent${index}Pitch` as MessageKey),
    agent: {
      name: t(`buddyRoles.${role}.agent${index}Name` as MessageKey),
      action: t(`buddyRoles.${role}.agent${index}Action` as MessageKey),
    },
  }))

  return [
    // The screen's headline already greets by name, so Buddy introduces
    // itself instead of repeating it.
    { id: 'hello', text: t('buddy.intro', { name }) },
    { id: 'read', text: t(`buddyRoles.${role}.opener` as MessageKey) },
    ...agents,
    { id: 'close', text: t('buddy.close') },
  ]
}
