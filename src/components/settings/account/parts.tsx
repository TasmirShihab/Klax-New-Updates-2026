import { useId, type InputHTMLAttributes, type ReactNode } from 'react'

export const inputClass = 'h-[44px] w-full rounded-[var(--radius-field)] border border-solid border-rule bg-surface px-[14px] text-sm text-grey-950 outline-none placeholder:text-grey-500 focus:border-grey-400'
export const selectClass = `${inputClass} cursor-pointer`
export const outlineButton = 'flex h-[38px] shrink-0 cursor-pointer items-center justify-center gap-[8px] rounded-[var(--radius-pill)] border border-solid border-grey-200 bg-surface px-[16px] text-sm font-medium whitespace-nowrap text-grey-950 hover:bg-grey-50'
export const solidButton = 'flex h-[38px] shrink-0 cursor-pointer items-center justify-center gap-[8px] rounded-[var(--radius-pill)] bg-grey-950 px-[16px] text-sm font-medium whitespace-nowrap text-white hover:bg-grey-800 disabled:cursor-not-allowed disabled:bg-grey-200'
export const quietButton = 'flex h-[38px] shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-pill)] px-[12px] text-sm font-medium whitespace-nowrap text-grey-600 hover:bg-grey-100 hover:text-grey-950'

/** A titled card. Its rows lay out against the card's own width, not the window's. */
export function Card({ title, sub, right, children, footer }: { title: string; sub?: string; right?: ReactNode; children?: ReactNode; footer?: ReactNode }) {
  return (
    <section className="@container min-w-0 rounded-[var(--radius-card)] border border-solid border-rule bg-surface">
      <header className={`flex flex-wrap items-start justify-between gap-[12px] p-[16px] md:px-[24px] md:pt-[20px] ${children ? 'pb-[4px] md:pb-[4px]' : 'md:pb-[20px]'}`}>
        <div className="flex min-w-0 flex-1 basis-[240px] flex-col gap-[2px]">
          <h2 className="text-base/[var(--leading-snug)] font-medium text-grey-950">{title}</h2>
          {sub && <p className="text-sm/[var(--leading-snug)] text-grey-500">{sub}</p>}
        </div>
        {right}
      </header>
      {children && <div className="px-[16px] pb-[8px] md:px-[24px]">{children}</div>}
      {footer && <div className="flex flex-wrap items-center justify-end gap-[8px] border-t border-solid border-rule px-[16px] py-[12px] md:px-[24px]">{footer}</div>}
    </section>
  )
}

/** One setting: what it is on the left, its control on the right. */
export function Row({ label, hint, htmlFor, children }: { label: string; hint?: ReactNode; htmlFor?: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-[8px] border-b border-solid border-rule py-[14px] last:border-b-0 @2xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] @2xl:items-center @2xl:gap-[24px]">
      <div className="flex min-w-0 flex-col gap-[2px]">
        <label htmlFor={htmlFor} className="text-sm/[var(--leading-snug)] font-medium text-grey-950">{label}</label>
        {hint && <span className="text-xs/[var(--leading-snug)] text-grey-500">{hint}</span>}
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  )
}

export function Switch({ on, label, disabled, onChange }: { on: boolean; label: string; disabled?: boolean; onChange: () => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={onChange} className={`relative h-[24px] w-[42px] shrink-0 cursor-pointer rounded-[var(--radius-pill)] transition-colors disabled:cursor-not-allowed ${on ? 'bg-grey-900 disabled:bg-grey-400' : 'bg-grey-200 disabled:bg-grey-100'}`}>
      <span className={`absolute top-[3px] size-[18px] rounded-[var(--radius-pill)] bg-white shadow-[var(--shadow-resting)] transition-[left] ${on ? 'left-[21px]' : 'left-[3px]'}`} />
    </button>
  )
}

export function Field({ label, hint, error, value, onChange, ...input }: { label: string; hint?: string; error?: string; value: string; onChange: (v: string) => void } & Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'>) {
  const id = useId()
  return (
    <div className="flex flex-col gap-[6px]">
      <label htmlFor={id} className="text-sm font-medium text-grey-950">{label}</label>
      <input {...input} id={id} value={value} aria-invalid={!!error} onChange={(e) => onChange(e.target.value)} className={`${inputClass} ${error ? 'border-alert' : ''}`} />
      {error ? <p role="alert" className="text-xs/[var(--leading-snug)] text-alert">{error}</p> : hint && <p className="text-xs/[var(--leading-snug)] text-grey-500">{hint}</p>}
    </div>
  )
}

export function StatusTag({ on, children }: { on?: boolean; children: ReactNode }) {
  return <span className={`inline-flex shrink-0 items-center rounded-[var(--radius-pill)] px-[10px] py-[2px] text-xs font-medium ${on ? 'bg-success-tint text-success' : 'bg-grey-100 text-grey-600'}`}>{children}</span>
}

/** Pick one of a few short options. */
export function ChoicePills<T extends string>({ label, options, value, onChange }: { label: string; options: { id: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-[6px]">
      {options.map((o) => (
        <button key={o.id} type="button" role="radio" aria-checked={value === o.id} onClick={() => onChange(o.id)} className={`h-[38px] cursor-pointer rounded-[var(--radius-pill)] border border-solid px-[14px] text-sm ${value === o.id ? 'border-grey-900 bg-grey-900 font-medium text-white' : 'border-rule bg-surface text-grey-600 hover:text-grey-950'}`}>
          {o.label}
        </button>
      ))}
    </div>
  )
}
