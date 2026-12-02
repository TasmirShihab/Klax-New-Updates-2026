import type { UsageState } from '../../lib/adminUsage'

const fills: Record<UsageState, string> = {
  ok: 'bg-grey-900',
  near: 'bg-caution',
  limit: 'bg-alert',
}

const tones: Record<UsageState, string> = {
  ok: 'text-grey-800',
  near: 'text-caution',
  limit: 'text-alert',
}

/** Whole percent, never 100% until it is full and never 0% once something is used. */
export function percentLabel(value: number, max: number) {
  if (max <= 0 || value <= 0) return '0%'
  if (value >= max) return '100%'
  const share = (value / max) * 100
  return share < 1 ? '<1%' : `${Math.min(99, Math.round(share))}%`
}

/**
 * A usage bar with its percentage at the end. Ink by default; colour only arrives
 * when there is something to act on, so a table of healthy members reads as one
 * quiet grey column and the one that ran out is the only thing that speaks.
 */
export function Meter({
  value,
  max,
  state = 'ok',
  label,
  pct = true,
  className = '',
}: {
  value: number
  max: number
  state?: UsageState
  /** Accessible name — the visible numbers sit beside the bar, not in it. */
  label: string
  /** Show the percentage after the bar. Off only where it is already printed nearby. */
  pct?: boolean
  className?: string
}) {
  const width = Math.min(100, Math.round((value / max) * 100))

  const bar = (
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-valuetext={`${percentLabel(value, max)} used`}
      className={`h-[6px] w-full min-w-0 overflow-hidden rounded-[var(--radius-pill)] bg-grey-100 ${pct ? 'flex-1' : className}`}
    >
      <div
        className={`h-full rounded-[var(--radius-pill)] ${fills[state]}`}
        style={{ width: `${Math.max(width, value > 0 ? 2 : 0)}%` }}
      />
    </div>
  )

  if (!pct) return bar

  return (
    <div className={`flex w-full min-w-0 items-center gap-[10px] ${className}`}>
      {bar}
      <span aria-hidden className={`figures w-[36px] shrink-0 text-right text-xs/[var(--leading-snug)] font-medium ${tones[state]}`}>
        {percentLabel(value, max)}
      </span>
    </div>
  )
}
