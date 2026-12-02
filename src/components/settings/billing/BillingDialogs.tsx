import { useState } from 'react'
import { Dialog, buttonPrimary, buttonQuiet } from '../Dialog'
import type { BillingDetails } from '../../../lib/team'

const fieldClass = 'h-[44px] w-full rounded-[var(--radius-field)] border border-solid border-rule bg-surface px-[14px] text-sm text-grey-950 outline-none placeholder:text-grey-500 focus:border-grey-400'

function Field({ label, value, onChange, ...input }: { label: string; value: string; onChange: (v: string) => void } & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'>) {
  return (
    <label className="flex flex-col gap-[6px]">
      <span className="text-sm font-medium text-grey-950">{label}</span>
      <input {...input} value={value} onChange={(e) => onChange(e.target.value)} className={fieldClass} />
    </label>
  )
}

export function CardDialog({ onSave, onClose }: { onSave: (card: string, expiry: string) => void; onClose: () => void }) {
  const [number, setNumber] = useState('')
  const [expiry, setExpiry] = useState('')
  const [cvc, setCvc] = useState('')
  const digits = number.replace(/\D/g, '')
  const ready = digits.length >= 12 && /^\d{2}\s*\/\s*\d{2,4}$/.test(expiry.trim()) && cvc.length >= 3

  return (
    <Dialog
      title="Change payment method"
      subtitle="Used for your next bill and any credits you buy."
      width={460}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={buttonQuiet}>
            Cancel
          </button>
          <button type="button" disabled={!ready} onClick={() => onSave(`Card ending ${digits.slice(-4)}`, expiry.trim())} className={buttonPrimary}>
            Save card
          </button>
        </>
      }
    >
      <Field label="Card number" value={number} onChange={setNumber} inputMode="numeric" autoComplete="cc-number" placeholder="1234 5678 9012 3456" />
      <div className="grid grid-cols-2 gap-[12px]">
        <Field label="Expiry" value={expiry} onChange={setExpiry} autoComplete="cc-exp" placeholder="MM / YY" />
        <Field label="CVC" value={cvc} onChange={setCvc} inputMode="numeric" autoComplete="cc-csc" placeholder="123" />
      </div>
    </Dialog>
  )
}

export function DetailsDialog({ details, onSave, onClose }: { details: BillingDetails; onSave: (d: BillingDetails) => void; onClose: () => void }) {
  const [draft, setDraft] = useState(details)
  const set = (key: keyof BillingDetails) => (value: string) => setDraft({ ...draft, [key]: value })
  const ready = draft.company.trim() && draft.address.trim() && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(draft.email)

  return (
    <Dialog
      title="Edit billing details"
      subtitle="These appear on your future invoices."
      width={520}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={buttonQuiet}>
            Cancel
          </button>
          <button type="button" disabled={!ready} onClick={() => onSave(draft)} className={buttonPrimary}>
            Save details
          </button>
        </>
      }
    >
      <Field label="Company" value={draft.company} onChange={set('company')} autoComplete="organization" />
      <Field label="Address" value={draft.address} onChange={set('address')} autoComplete="street-address" />
      <Field label="VAT number" value={draft.vat} onChange={set('vat')} />
      <Field label="Invoices go to" type="email" value={draft.email} onChange={set('email')} autoComplete="email" />
    </Dialog>
  )
}
