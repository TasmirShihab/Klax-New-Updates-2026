import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'

/**
 * A pop-up over the Settings window: dimmed backdrop, close on Esc or outside
 * click, focus on the window itself so opening it never pre-selects a choice.
 */
export function Dialog({
  eyebrow,
  title,
  subtitle,
  width = 560,
  footer,
  onClose,
  children,
}: {
  /** A small line above the title, such as the step. */
  eyebrow?: string
  title: string
  subtitle?: ReactNode
  width?: number
  footer: ReactNode
  onClose: () => void
  children?: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    ref.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      onClose()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [onClose])

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-grey-950/20 p-[24px]" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
        style={{ width }}
        className="relative flex max-h-full flex-col overflow-y-auto rounded-[var(--radius-composer)] bg-surface p-[28px] shadow-[var(--shadow-lifted)] outline-none"
      >
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="absolute top-[16px] right-[16px] flex size-[32px] cursor-pointer items-center justify-center rounded-[var(--radius-pill)] text-grey-600 hover:bg-grey-100 hover:text-grey-950"
        >
          <X size={18} aria-hidden />
        </button>
        <div className="flex flex-col gap-[4px] pr-[40px]">
          {eyebrow && <p className="figures text-xs/[var(--leading-snug)] font-medium text-grey-500">{eyebrow}</p>}
          <h2 id="dialog-title" className="text-[length:var(--text-lg)]/[var(--leading-snug)] font-medium text-grey-950">{title}</h2>
          {subtitle && <p className="text-sm/[var(--leading-snug)] text-grey-500">{subtitle}</p>}
        </div>
        {children && <div className="mt-[20px] flex flex-col gap-[18px]">{children}</div>}
        <div className="mt-[24px] flex flex-wrap items-center justify-end gap-[8px]">{footer}</div>
      </div>
    </div>
  )
}

export const buttonPrimary =
  'h-[40px] cursor-pointer rounded-[var(--radius-pill)] bg-grey-950 px-[20px] text-sm font-medium whitespace-nowrap text-white hover:bg-grey-800 disabled:cursor-not-allowed disabled:bg-grey-200'
export const buttonDanger =
  'h-[40px] cursor-pointer rounded-[var(--radius-pill)] bg-alert px-[20px] text-sm font-medium whitespace-nowrap text-white hover:bg-alert/90'
export const buttonOutline =
  'h-[40px] cursor-pointer rounded-[var(--radius-pill)] border border-solid border-rule bg-surface px-[18px] text-sm font-medium text-grey-900 hover:bg-grey-50'
export const buttonQuiet =
  'h-[40px] cursor-pointer rounded-[var(--radius-pill)] px-[18px] text-sm font-medium text-grey-900 hover:bg-grey-100'
