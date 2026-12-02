import { BuddyRoom } from './BuddyRoom'
import type { Profile } from '../../lib/profile'

type OnboardingProps = {
  /** Any name already known — from an invite, SSO, or a previous run. */
  knownName?: string
  onComplete: (profile: Profile) => void
}

/**
 * Onboarding is a conversation with Buddy: it asks, the user answers in one
 * field, and it answers back in the same balloon. See `BuddyRoom`.
 */
export function Onboarding({ onComplete }: OnboardingProps) {
  return <BuddyRoom onComplete={onComplete} />
}
