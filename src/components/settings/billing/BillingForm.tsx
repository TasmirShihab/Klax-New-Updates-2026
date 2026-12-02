import { useState, type ReactNode } from 'react'
import type { BillingDetails } from '../../../lib/team'

/** Shared by the paying dialogs: Add user's second step and Buy credits. */
export const fieldClass =
  'h-[44px] w-full min-w-0 rounded-[var(--radius-field)] border border-solid bg-surface px-[14px] text-sm text-grey-950 outline-none placeholder:text-grey-500 focus:border-grey-400'

export const fieldInput = (bad: boolean) => `${fieldClass} ${bad ? 'border-alert' : 'border-rule'}`

export function Field({ label, error, hint, children, className = '' }: { label: string; error?: string; hint?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <label className={`flex min-w-0 flex-col gap-[8px] ${className}`}>
      <span className="text-sm font-medium text-grey-950">{label}</span>
      {children}
      {error ? <span className="text-xs/[var(--leading-snug)] text-alert">{error}</span> : hint && <span className="text-xs/[var(--leading-snug)] text-grey-500">{hint}</span>}
    </label>
  )
}

/** Two thin bars under the title, filled up to the current step. */
export function Steps({ at }: { at: 1 | 2 }) {
  return (
    <div aria-hidden className="-mt-[6px] grid grid-cols-2 gap-[8px]">
      <span className="h-[4px] rounded-[var(--radius-pill)] bg-grey-950" />
      <span className={`h-[4px] rounded-[var(--radius-pill)] ${at === 2 ? 'bg-grey-950' : 'bg-grey-100'}`} />
    </div>
  )
}

/** Splits "Street 1, 8005 Zürich, Switzerland" into the fields the form asks for. */
function addressParts(address: string) {
  const [street = '', town = '', country = ''] = address.split(',').map((s) => s.trim())
  const [postal = '', ...city] = town.split(' ')
  return { street, postal, city: city.join(' '), country: country === 'Switzerland' ? 'CH' : country }
}

/** Enough to put on an invoice. Tax registration is optional. */
export const hasBillingDetails = (d: BillingDetails) => Boolean(d.company.trim() && d.address.trim() && d.email.trim())

const REQUIRED = ['legal', 'contact', 'email', 'street', 'postal', 'city', 'country'] as const
type Key = (typeof REQUIRED)[number] | 'vat'

/** The billing form's state, filled from what is saved, checked only once the person tries to pay. */
export function useBillingForm(details: BillingDetails, contact: string) {
  const parts = addressParts(details.address)
  const [bill, setBill] = useState({ legal: details.company, contact, email: details.email, street: parts.street, postal: parts.postal, city: parts.city, country: parts.country, vat: details.vat })
  const [tried, setTried] = useState(false)

  const missing = (key: Key) => key !== 'vat' && tried && !bill[key].trim()
  const valid = REQUIRED.every((key) => bill[key].trim())

  /** Marks the form as attempted. Returns the details to save, or null if something is missing. */
  function submit(): BillingDetails | null {
    setTried(true)
    if (!valid) return null
    const same = bill.street === parts.street && bill.postal === parts.postal && bill.city === parts.city && bill.country === parts.country
    return { company: bill.legal.trim(), email: bill.email.trim(), vat: bill.vat.trim(), address: same ? details.address : `${bill.street.trim()}, ${bill.postal.trim()} ${bill.city.trim()}, ${bill.country.trim().toUpperCase()}` }
  }

  const set = (key: Key) => (e: { target: { value: string } }) => setBill((b) => ({ ...b, [key]: e.target.value }))
  return { bill, set, missing, submit }
}

/** `heading` is off where the dialog's own title already says "Billing details". */
export function BillingFields({ form, heading = true }: { form: ReturnType<typeof useBillingForm>; heading?: boolean }) {
  const { bill, set, missing } = form
  return (
    <>
      {heading && (
        <div className="flex items-baseline justify-between gap-[16px] pt-[4px]">
          <h3 className="text-sm font-medium text-grey-950">Billing details</h3>
          <span className="text-xs text-grey-500">Saved when you pay</span>
        </div>
      )}
      <Field label="Legal name" error={missing('legal') ? 'Enter the legal name' : ''}>
        <input value={bill.legal} onChange={set('legal')} autoComplete="organization" className={fieldInput(missing('legal'))} />
      </Field>
      <div className="grid grid-cols-1 gap-[16px] sm:grid-cols-2">
        <Field label="Billing contact" error={missing('contact') ? 'Enter a contact' : ''}>
          <input value={bill.contact} onChange={set('contact')} autoComplete="name" className={fieldInput(missing('contact'))} />
        </Field>
        <Field label="Billing email" error={missing('email') ? 'Enter a billing email' : ''}>
          <input type="email" value={bill.email} onChange={set('email')} autoComplete="email" className={fieldInput(missing('email'))} />
        </Field>
      </div>
      <Field label="Address" error={missing('street') ? 'Enter the address' : ''}>
        <input value={bill.street} onChange={set('street')} autoComplete="street-address" className={fieldInput(missing('street'))} />
      </Field>
      <div className="grid grid-cols-1 gap-[16px] sm:grid-cols-2">
        <Field label="Postal code" error={missing('postal') ? 'Enter the postal code' : ''}>
          <input value={bill.postal} onChange={set('postal')} autoComplete="postal-code" className={fieldInput(missing('postal'))} />
        </Field>
        <Field label="City" error={missing('city') ? 'Enter the city' : ''}>
          <input value={bill.city} onChange={set('city')} autoComplete="address-level2" className={fieldInput(missing('city'))} />
        </Field>
        <Field label="Country code" error={missing('country') ? 'Enter the country code' : ''} hint="Two letters, like CH">
          <input value={bill.country} onChange={set('country')} maxLength={2} autoComplete="country" className={`${fieldInput(missing('country'))} uppercase`} />
        </Field>
        <Field label="Tax or VAT registration (optional)">
          <input value={bill.vat} onChange={set('vat')} className={fieldInput(false)} />
        </Field>
      </div>
    </>
  )
}
