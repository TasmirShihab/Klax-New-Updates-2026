import type { ReactNode } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { Popover, menuItem } from './Popover'
import { usePeriods } from '../scope'
import { PLAN_IDS, TEAM_PLANS, chf, seatPrice, unitOf, type PlanId } from '../../../lib/team'

/**
 * Where a plan is given. Each option says how many seats are free, so the admin
 * never has to leave the list to find out; a plan with no seat free stays
 * selectable and leads to buying one.
 */
export function PlanPicker({
  value,
  free,
  label,
  onPick,
  className = '',
  align,
  hideRemove,
  renderTrigger,
}: {
  value: PlanId | null
  free: Record<PlanId, number>
  /** What assistive tech hears: "Plan for Alvi Ehsan". */
  label: string
  onPick: (plan: PlanId | null) => void
  className?: string
  align?: 'left' | 'right'
  hideRemove?: boolean
  renderTrigger?: (p: { open: boolean; toggle: () => void }) => ReactNode
}) {
  const periods = usePeriods()
  return (
    <Popover
      width={296}
      align={align}
      className={className}
      trigger={renderTrigger ?? (({ open, toggle }) => (
        <button
          type="button"
          aria-label={label}
          aria-expanded={open}
          onClick={toggle}
          className={`flex h-[36px] w-full cursor-pointer items-center justify-between gap-[8px] rounded-[var(--radius-control)] border border-solid bg-surface px-[12px] text-sm hover:bg-grey-50 ${
            open ? 'border-grey-400' : 'border-rule'
          } ${value ? 'text-grey-950' : 'text-grey-500'}`}
        >
          <span className="truncate">{value ? TEAM_PLANS[value].name : 'Give a plan'}</span>
          <ChevronDown size={15} className="shrink-0 text-grey-500" aria-hidden />
        </button>
      ))}
    >
      {(close) => (
        <>
          {PLAN_IDS.map((id) => {
            const on = value === id
            const seats = free[id]
            return (
              <button
                key={id}
                type="button"
                aria-pressed={on}
                onClick={() => {
                  close()
                  if (!on) onPick(id)
                }}
                className={`${menuItem} py-[8px]`}
              >
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-sm/[var(--leading-snug)] font-medium text-grey-950">{TEAM_PLANS[id].name}</span>
                  <span className="figures text-xs/[var(--leading-snug)] text-grey-500">
                    {chf(seatPrice(id, periods[id]))} / {unitOf(periods[id])} · {on ? 'Current plan' : seats > 0 ? `${seats} ${seats === 1 ? 'seat' : 'seats'} free` : 'No seat free, buy one'}
                  </span>
                </span>
                {on && <Check size={16} className="shrink-0 text-grey-950" aria-hidden />}
              </button>
            )
          })}
          {value && !hideRemove && (
            <>
              <div className="my-[4px] border-t border-solid border-rule" />
              <button
                type="button"
                onClick={() => {
                  close()
                  onPick(null)
                }}
                className={menuItem}
              >
                Remove plan
              </button>
            </>
          )}
        </>
      )}
    </Popover>
  )
}
