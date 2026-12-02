import { useEffect, useRef, useState, type ReactNode } from 'react'

/**
 * A small panel under its trigger, used for the plan picker, filters and row
 * menus. Closes on Esc or an outside press; opens upward near the window's edge.
 */
export function Popover({
  trigger,
  width,
  align = 'left',
  className = '',
  children,
}: {
  trigger: (p: { open: boolean; toggle: () => void }) => ReactNode
  width: number
  align?: 'left' | 'right'
  className?: string
  children: (close: () => void) => ReactNode
}) {
  const [open, setOpen] = useState(false)
  const [up, setUp] = useState(false)
  const [left, setLeft] = useState(0)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onPress = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('pointerdown', onPress)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('pointerdown', onPress)
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  function toggle() {
    const box = ref.current?.getBoundingClientRect()
    if (box) {
      setUp(window.innerHeight - box.bottom < 300 && box.top > 300)
      /* Stay inside the window, whichever side it is aligned to. */
      const wanted = align === 'right' ? box.right - width : box.left
      setLeft(Math.max(16, Math.min(wanted, window.innerWidth - width - 16)) - box.left)
    }
    setOpen(!open)
  }

  return (
    <div ref={ref} className={`relative ${className}`}>
      {trigger({ open, toggle })}
      {open && (
        <div
          style={{ width, left }}
          className={`absolute z-20 max-w-[calc(100vw-32px)] rounded-[var(--radius-field)] border border-solid border-rule bg-surface p-[6px] shadow-[var(--shadow-lifted)] ${
            up ? 'bottom-[calc(100%+6px)]' : 'top-[calc(100%+6px)]'
          }`}
        >
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  )
}

export const menuItem =
  'flex min-h-[38px] w-full cursor-pointer items-center gap-[10px] rounded-[var(--radius-xs)] px-[10px] text-left text-sm text-grey-900 hover:bg-grey-50'

export const quietButton =
  'flex h-[40px] shrink-0 cursor-pointer items-center gap-[8px] rounded-[var(--radius-control)] border border-solid border-rule bg-surface px-[14px] text-sm font-medium text-grey-900 hover:bg-grey-50'

export function Avatar({ name }: { name: string }) {
  return (
    <span aria-hidden className="flex size-[36px] shrink-0 items-center justify-center rounded-[var(--radius-pill)] bg-grey-50 text-xs font-medium text-grey-950">
      {name}
    </span>
  )
}
