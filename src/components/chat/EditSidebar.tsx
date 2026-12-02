import { useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Dialog, buttonPrimary } from '../settings/Dialog'
import { MAX_PINS } from '../../lib/sidebarPins'
import { ring } from './Menu'

/**
 * Which places sit in the sidebar, between Search and More. Ticking shows one
 * straight away. Two is the most: once both are used the rest can't be ticked,
 * and the line beside Done says why and what to do.
 */
export function EditSidebar({ places, pins, onChange, onClose }: { places: { id: string; label: string; icon: ReactNode }[]; pins: string[]; onChange: (pins: string[]) => void; onClose: () => void }) {
  /** What opened the window, to give focus back to. */
  const [from] = useState(() => document.activeElement)
  useEffect(() => () => {
    if (from instanceof HTMLElement && from.isConnected) from.focus()
  }, [from])

  const full = pins.length >= MAX_PINS
  const toggle = (id: string) => onChange(pins.includes(id) ? pins.filter((p) => p !== id) : [...pins, id])

  return createPortal(
    <div className="fixed inset-0 z-50">
      <Dialog
        title="Edit sidebar"
        subtitle={`Pick up to ${MAX_PINS} options to add`}
        width={440}
        onClose={onClose}
        footer={
          <>
            <p id="sidebar-limit" role="status" className="figures mr-auto flex min-w-0 flex-col text-xs/[var(--leading-snug)] text-grey-600">
              <span className="font-medium text-grey-950">
                {pins.length} of {MAX_PINS} added
              </span>
              {full && <span>Remove one to add another</span>}
            </p>
            <button type="button" onClick={onClose} className={`${buttonPrimary} ${ring}`}>
              Done
            </button>
          </>
        }
      >
        <fieldset aria-describedby="sidebar-limit">
          <legend className="sr-only">Places in the sidebar</legend>
          <ul className="-mx-[8px] flex flex-col gap-[2px]">
            {places.map((p) => {
              const on = pins.includes(p.id)
              const off = full && !on
              return (
                <li key={p.id}>
                  <label className={`flex h-[44px] items-center gap-[12px] rounded-[var(--radius-xs)] px-[8px] text-sm transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-grey-900 ${off ? 'cursor-not-allowed text-grey-400' : 'cursor-pointer text-grey-950 hover:bg-grey-50'}`}>
                    <input type="checkbox" checked={on} disabled={off} onChange={() => toggle(p.id)} className="size-[16px] shrink-0 cursor-pointer accent-grey-950 outline-none disabled:cursor-not-allowed" />
                    <span className="flex size-[28px] shrink-0 items-center justify-center">{p.icon}</span>
                    {p.label}
                  </label>
                </li>
              )
            })}
          </ul>
        </fieldset>
      </Dialog>
    </div>,
    document.body,
  )
}
