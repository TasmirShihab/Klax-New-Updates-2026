import { useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Dialog, buttonPrimary, buttonQuiet } from '../settings/Dialog'
import { ring } from './Menu'

export type Pick = { id: string; label: string; icon?: ReactNode; meta?: string; /** Said instead of `meta` once it is unticked. */ leaving?: string }

/** A list to tick things on and off in, saved together. */
export function PickDialog({ title, subtitle, items, value, onSave, onClose }: { title: string; subtitle: string; items: Pick[]; value: string[]; onSave: (ids: string[]) => void; onClose: () => void }) {
  const [picked, setPicked] = useState(value)
  return createPortal(
    <div className="fixed inset-0 z-50">
      <Dialog
        title={title}
        subtitle={subtitle}
        width={440}
        onClose={onClose}
        footer={
          <>
            <button type="button" onClick={onClose} className={`${buttonQuiet} ${ring}`}>
              Cancel
            </button>
            <button type="button" onClick={() => onSave(picked)} className={`${buttonPrimary} ${ring}`}>
              Save
            </button>
          </>
        }
      >
        <PickList items={items} value={picked} was={value} onChange={setPicked} />
      </Dialog>
    </div>,
    document.body,
  )
}

export function PickList({ items, value, was = [], onChange }: { items: Pick[]; value: string[]; was?: string[]; onChange: (ids: string[]) => void }) {
  return (
    <ul className="-mx-[8px] flex max-h-[320px] flex-col gap-[2px] overflow-y-auto [scrollbar-width:thin]">
      {items.map((i) => {
        const on = value.includes(i.id)
        const leaving = !on && was.includes(i.id) && i.leaving
        const meta = leaving || i.meta
        return (
          <li key={i.id}>
            <label className="flex min-h-[52px] cursor-pointer items-center gap-[12px] rounded-[var(--radius-xs)] px-[8px] py-[6px] transition-colors hover:bg-grey-50 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-grey-900">
              <input type="checkbox" checked={on} onChange={() => onChange(on ? value.filter((x) => x !== i.id) : [...value, i.id])} className="size-[16px] shrink-0 cursor-pointer accent-grey-950 outline-none" />
              {i.icon && <span className="flex size-[28px] shrink-0 items-center justify-center">{i.icon}</span>}
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm font-medium text-grey-950">{i.label}</span>
                {meta && <span className={`truncate text-xs/[var(--leading-snug)] ${leaving ? 'text-alert' : 'text-grey-500'}`}>{meta}</span>}
              </span>
            </label>
          </li>
        )
      })}
    </ul>
  )
}
