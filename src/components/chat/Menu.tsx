import { Fragment, useEffect, useId, useRef, useState, type ReactNode, type RefObject } from 'react'
import { Check } from 'lucide-react'

/** The one focus ring for this screen: ink, offset, never brand (contrast). */
export const ring = 'outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-grey-900'

/**
 * Open/close state for anything that pops over the page. Closes on Escape or a
 * pointer outside, and hands focus back to the trigger on Escape so a keyboard
 * user is never left stranded.
 */
export function useDismissable<T extends HTMLElement = HTMLDivElement>() {
  const [open, setOpen] = useState(false)
  const root = useRef<T>(null)
  const trigger = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointer = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      trigger.current?.focus()
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return { open, setOpen, root, trigger }
}

type Item = { label: string; onSelect: () => void; selected?: boolean; danger?: boolean; /** Optional glyph before the label. */ icon?: ReactNode; /** A line above it, parting it from the items before. */ divided?: boolean }

/**
 * A small action or choice list. Arrow keys move between items, Home/End jump,
 * and the first item takes focus when it opens.
 */
export function MenuList({
  items,
  label,
  className = '',
  listRef,
}: {
  items: Item[]
  label: string
  className?: string
  listRef?: RefObject<HTMLDivElement | null>
}) {
  const id = useId()
  const own = useRef<HTMLDivElement>(null)
  const ref = listRef ?? own
  const choice = items.some((i) => i.selected !== undefined)

  useEffect(() => {
    const first = ref.current?.querySelector<HTMLButtonElement>('[aria-checked="true"], button')
    first?.focus()
  }, [ref])

  function onKeyDown(e: React.KeyboardEvent) {
    const buttons = [...(ref.current?.querySelectorAll<HTMLButtonElement>('button') ?? [])]
    const at = buttons.indexOf(document.activeElement as HTMLButtonElement)
    const go = (i: number) => buttons[(i + buttons.length) % buttons.length]?.focus()
    if (e.key === 'ArrowDown') go(at + 1)
    else if (e.key === 'ArrowUp') go(at - 1)
    else if (e.key === 'Home') go(0)
    else if (e.key === 'End') go(buttons.length - 1)
    else return
    e.preventDefault()
  }

  return (
    <div
      ref={ref}
      id={id}
      role="menu"
      aria-label={label}
      onKeyDown={onKeyDown}
      className={`menu-pop absolute z-30 flex min-w-[180px] flex-col gap-[2px] rounded-[var(--radius-card)] border border-solid border-rule bg-surface p-[6px] shadow-[var(--shadow-lifted)] ${className}`}
    >
      {items.map((item) => (
        <Fragment key={item.label}>
        {item.divided && <div role="separator" className="mx-[10px] my-[4px] h-px shrink-0 bg-rule" />}
        <button
          type="button"
          role={choice ? 'menuitemradio' : 'menuitem'}
          aria-checked={choice ? !!item.selected : undefined}
          onClick={item.onSelect}
          className={`flex h-[36px] w-full cursor-pointer items-center gap-[10px] rounded-[var(--radius-xs)] px-[10px] text-left text-sm whitespace-nowrap transition-colors duration-150 ${ring} ${
            item.danger ? 'text-alert hover:bg-alert-tint' : 'text-grey-900 hover:bg-grey-50'
          }`}
        >
          {item.icon && <span className="flex size-[20px] shrink-0 items-center justify-center text-grey-600">{item.icon}</span>}
          <span className="min-w-0 flex-1 truncate">{item.label}</span>
          {item.selected && <Check size={16} strokeWidth={1.75} aria-hidden className="shrink-0" />}
        </button>
        </Fragment>
      ))}
    </div>
  )
}

/** A trigger plus its menu, for the common case. */
export function MenuButton({
  label,
  items,
  children,
  buttonClass,
  menuClass = '',
  title,
  anchor = 'self',
}: {
  label: string
  items: Item[]
  children: ReactNode
  buttonClass: string
  menuClass?: string
  title?: string
  /** 'self' places the menu against the trigger; 'parent' against the nearest positioned ancestor, e.g. a title the trigger sits beside. */
  anchor?: 'self' | 'parent'
}) {
  const { open, setOpen, root, trigger } = useDismissable()
  return (
    <div ref={root} className={anchor === 'self' ? 'relative' : ''}>
      <button
        ref={trigger}
        type="button"
        aria-label={label}
        title={title ?? label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={`${buttonClass} ${ring}`}
      >
        {children}
      </button>
      {open && (
        <MenuList
          label={label}
          className={menuClass}
          items={items.map((i) => ({
            ...i,
            onSelect: () => {
              i.onSelect()
              setOpen(false)
              trigger.current?.focus()
            },
          }))}
        />
      )}
    </div>
  )
}
