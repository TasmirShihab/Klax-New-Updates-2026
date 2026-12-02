import { BuddyFace } from '../buddy'
import type { ChatAgent } from '../../lib/agentChat'

export const shortName = (a: ChatAgent) => a.name.split(' - ')[0]

/** One agent's picture, or Buddy. */
export function Face({ agent, size = 24, className = '' }: { agent: ChatAgent; size?: number; className?: string }) {
  if (!agent.avatar)
    return (
      <span style={{ width: size, height: size }} className={`flex shrink-0 items-center justify-center overflow-hidden rounded-[var(--radius-pill)] ${className}`}>
        <span style={{ zoom: size / 28 }}>
          <BuddyFace size="sm" />
        </span>
      </span>
    )
  return <img src={agent.avatar} alt="" width={size} height={size} style={{ width: size, height: size }} className={`shrink-0 rounded-[var(--radius-pill)] bg-surface object-cover ${className}`} />
}

/** Several agents as an overlapping row; more than `max` ends in a count. */
export function Faces({ agents, size = 24, max = 4, edge = 'border-surface' }: { agents: ChatAgent[]; size?: number; max?: number; /** The colour behind them. */ edge?: string }) {
  if (!agents.length) return null
  const shown = agents.length > max ? agents.slice(0, max - 1) : agents
  const rest = agents.length - shown.length
  return (
    <span className="flex shrink-0 items-center" role="img" aria-label={agents.map(shortName).join(', ')} title={agents.map(shortName).join(', ')}>
      {shown.map((a, i) => (
        <span key={a.id} style={{ marginLeft: i ? -6 : 0 }} className={`rounded-[var(--radius-pill)] border-2 border-solid ${edge} bg-surface`}>
          <Face agent={a} size={size} />
        </span>
      ))}
      {rest > 0 && (
        <span style={{ marginLeft: -6, height: size + 4, minWidth: size + 4 }} className={`figures flex items-center justify-center rounded-[var(--radius-pill)] border-2 border-solid ${edge} bg-grey-100 px-[4px] text-[10px] font-medium text-grey-900`}>
          +{rest}
        </span>
      )}
    </span>
  )
}
