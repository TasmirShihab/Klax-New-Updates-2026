import { BuddyFace } from '../buddy'
import type { Agent } from '../../lib/agents'

const boxes = { sm: 28, md: 36, lg: 44 } as const

/**
 * An agent's mark. Buddy is drawn as itself; a user agent gets a monogram tile,
 * because a saved configuration has no face and inventing one for it would
 * dilute the one character the product does have.
 */
export function AgentAvatar({
  agent,
  size = 'md',
  name,
}: {
  agent: Agent
  size?: keyof typeof boxes
  name: string
}) {
  const px = boxes[size]

  if (agent.kind === 'buddy') {
    return <BuddyFace mood="idle" size={size === 'lg' ? 'md' : 'sm'} />
  }

  return (
    <span
      aria-hidden
      style={{ width: px, height: px }}
      className="flex shrink-0 items-center justify-center rounded-[var(--radius-control)] border border-solid border-grey-100 bg-grey-50 text-sm font-medium text-grey-900"
    >
      {name.slice(0, 1).toUpperCase()}
    </span>
  )
}
