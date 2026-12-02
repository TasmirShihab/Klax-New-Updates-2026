import { Check } from 'lucide-react'

/** An agent has finished and you haven't looked yet. Gone once you open the chat. */
export function DoneMark({ className = '' }: { className?: string }) {
  return (
    <span aria-hidden className={`done-mark flex size-[16px] shrink-0 items-center justify-center rounded-[var(--radius-pill)] border-solid bg-success text-white ${className}`}>
      <Check size={9} strokeWidth={3.5} />
    </span>
  )
}
