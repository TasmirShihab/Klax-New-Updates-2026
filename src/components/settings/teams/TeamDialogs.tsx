import { useState, type ReactNode } from 'react'
import { ChevronDown, CreditCard, Lock, Search } from 'lucide-react'
import { Dialog, buttonDanger, buttonOutline, buttonPrimary, buttonQuiet } from '../Dialog'
import { usePeriods } from '../scope'
import { PLAN_IDS, TEAM_PLANS, chf, initials, num, seatPrice, unitOf, type BillingDetails, type Person, type PlanId, type Role } from '../../../lib/team'
import { Avatar } from './Popover'
import { BillingFields, Field, Steps, fieldClass, fieldInput, useBillingForm } from '../billing/BillingForm'

function PayWith({ card }: { card: string }) {
  if (!card)
    return (
      <p className="flex items-center gap-[8px] text-xs/[var(--leading-snug)] text-grey-600">
        <Lock size={14} aria-hidden className="shrink-0" /> No card saved yet. You'll add one at checkout and can save it for next time.
      </p>
    )
  return (
    <div className="flex items-center gap-[10px] rounded-[var(--radius-control)] border border-solid border-rule px-[14px] py-[10px] text-sm text-grey-900">
      <CreditCard size={16} strokeWidth={1.6} aria-hidden /> {card}
    </div>
  )
}

function Select({ value, onChange, invalid, children, label }: { value: string; onChange: (v: string) => void; invalid?: boolean; children: ReactNode; label?: string }) {
  return (
    <span className="relative flex">
      <select value={value} aria-label={label} onChange={(e) => onChange(e.target.value)} className={`${fieldClass} cursor-pointer appearance-none pr-[40px] ${invalid ? 'border-alert' : 'border-rule'} ${value ? '' : 'text-grey-500'}`}>
        {children}
      </select>
      <ChevronDown size={16} className="pointer-events-none absolute top-1/2 right-[14px] -translate-y-1/2 text-grey-500" aria-hidden />
    </span>
  )
}

export type NewUser = { firstName: string; lastName: string; email: string; role: Role; plan: PlanId | null }

/**
 * Add user. Name, email, role and an optional plan. A plan with a free seat uses it
 * and the invite goes at once. A plan with no free seat adds a second step: billing
 * details and the seat price, paid with the invite. Only then does the stepper show.
 * With no seats bought at all, paying is the likely path, so it opens on Starter and
 * the stepper is there from the start.
 */
export function AddUserDialog({
  free,
  seats,
  existing,
  details,
  card,
  contact,
  onInvite,
  onClose,
}: {
  free: Record<PlanId, number>
  seats: Record<PlanId, number>
  existing: string[]
  details: BillingDetails
  card: string
  /** Who to put down as the billing contact if nobody is yet. */
  contact: string
  onInvite: (user: NewUser, billing?: BillingDetails) => void
  onClose: () => void
}) {
  const periods = usePeriods()
  const [step, setStep] = useState<1 | 2>(1)
  const [tried, setTried] = useState(false)
  const [user, setUser] = useState(() => ({
    firstName: '',
    lastName: '',
    email: '',
    role: '' as Role | '',
    plan: (PLAN_IDS.every((id) => seats[id] === 0) ? 'starter' : '') as PlanId | '',
  }))
  const billing = useBillingForm(details, contact)

  const plan = user.plan || null
  const buying = plan !== null && free[plan] === 0
  const price = plan ? `${chf(seatPrice(plan, periods[plan]))}` : ''
  const set = (key: keyof typeof user) => (value: string) => setUser((u) => ({ ...u, [key]: value }))

  const email = user.email.trim().toLowerCase()
  const errors = {
    firstName: user.firstName.trim() ? '' : 'Enter a first name',
    lastName: user.lastName.trim() ? '' : 'Enter a last name',
    email: !email ? 'Enter an email address' : !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ? 'This email address looks wrong' : existing.includes(email) ? 'This person is already in your team' : '',
    role: user.role ? '' : 'Choose a role',
  }
  const valid = !Object.values(errors).some(Boolean)
  const show = (key: keyof typeof errors) => (tried ? errors[key] : '')

  const result = (): NewUser => ({ firstName: user.firstName.trim(), lastName: user.lastName.trim(), email, role: user.role as Role, plan })

  function next() {
    setTried(true)
    if (!valid) return
    if (buying) setStep(2)
    else onInvite(result())
  }

  function pay() {
    const saved = billing.submit()
    if (saved) onInvite(result(), saved)
  }

  const input = fieldInput

  if (step === 2 && plan) {
    return (
      <Dialog
        eyebrow="Step 2 of 2"
        title="Review and pay"
        subtitle="Check the seat price, then pay to send the invitation."
        width={600}
        onClose={onClose}
        footer={
          <>
            <button type="button" onClick={() => setStep(1)} className={`${buttonOutline} mr-auto`}>
              Back
            </button>
            <button type="button" onClick={pay} className={buttonPrimary}>
              {card ? `Pay ${price} and invite` : 'Continue to checkout'}
            </button>
          </>
        }
      >
        <Steps at={2} />

        <div className="flex flex-col gap-[10px] rounded-[var(--radius-card)] border border-solid border-rule p-[16px]">
          <div className="flex items-baseline justify-between gap-[16px]">
            <span className="text-sm text-grey-950">
              1 {TEAM_PLANS[plan].name} seat <span className="text-grey-500">for {user.firstName.trim()} {user.lastName.trim()}</span>
            </span>
            <span className="figures text-sm font-medium whitespace-nowrap text-grey-950">
              {price} / {unitOf(periods[plan])}
            </span>
          </div>
          <p className="figures text-xs/[var(--leading-snug)] text-grey-500">
            {seats[plan]
              ? `You have ${num(seats[plan])} ${TEAM_PLANS[plan].name} ${seats[plan] === 1 ? 'seat' : 'seats'}, none free. This adds one, billed ${periods[plan]} from today.`
              : `Your first ${TEAM_PLANS[plan].name} seat, billed ${periods[plan]} from today.`}
          </p>
          <PayWith card={card} />
        </div>

        <BillingFields form={billing} />
      </Dialog>
    )
  }

  return (
    <Dialog
      eyebrow={buying ? 'Step 1 of 2' : undefined}
      title="Add user"
      subtitle="Enter their details to send an invitation."
      width={600}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={buttonQuiet}>
            Cancel
          </button>
          <button type="button" onClick={next} className={buttonPrimary}>
            {buying ? 'Continue' : 'Invite user'}
          </button>
        </>
      }
    >
      {buying && <Steps at={1} />}

      <div className="grid grid-cols-1 gap-[16px] sm:grid-cols-2">
        <Field label="First name*" error={show('firstName')}>
          <input value={user.firstName} onChange={(e) => set('firstName')(e.target.value)} autoComplete="off" placeholder="First name" className={input(!!show('firstName'))} />
        </Field>
        <Field label="Last name*" error={show('lastName')}>
          <input value={user.lastName} onChange={(e) => set('lastName')(e.target.value)} autoComplete="off" placeholder="Last name" className={input(!!show('lastName'))} />
        </Field>
      </div>
      <Field label="Email*" error={show('email')}>
        <input type="email" value={user.email} onChange={(e) => set('email')(e.target.value)} autoComplete="off" placeholder="name@company.com" className={input(!!show('email'))} />
      </Field>
      <Field label="Role*" error={show('role')} hint={user.role === 'Admin' ? 'Can manage people, plans and billing.' : user.role === 'Member' ? 'Can use Klax with the plan you give them.' : undefined}>
        <Select value={user.role} onChange={set('role')} invalid={!!show('role')}>
          <option value="" disabled>
            Select a role
          </option>
          <option value="Member">Member</option>
          <option value="Admin">Admin</option>
        </Select>
      </Field>
      <Field
        label="Plan (optional)"
        hint={
          !plan ? (
            'No seat is used. You can give them a plan later.'
          ) : buying ? (
            <>
              No {TEAM_PLANS[plan].name} seat is free. You'll buy one in the next step: <span className="font-medium text-grey-950">{price} / {unitOf(periods[plan])}</span>.
            </>
          ) : (
            `Uses 1 of your ${free[plan]} free ${TEAM_PLANS[plan].name} ${free[plan] === 1 ? 'seat' : 'seats'}.`
          )
        }
      >
        <Select value={user.plan} onChange={set('plan')}>
          <option value="">No plan</option>
          {PLAN_IDS.map((id) => (
            <option key={id} value={id}>
              {TEAM_PLANS[id].name} · {seats[id] ? `${free[id]}/${seats[id]} seats free` : 'No seats yet'} · {chf(seatPrice(id, periods[id]))} / {unitOf(periods[id])}
            </option>
          ))}
        </Select>
      </Field>
    </Dialog>
  )
}

/**
 * Who may use the shared credits. There are no amounts: the pool is one number
 * for the whole workspace, and this decides only who can draw from it.
 */
export function CreditAccessDialog({ people, pool, onSave, onClose }: { people: Person[]; pool: number; onSave: (ids: string[]) => void; onClose: () => void }) {
  const eligible = people.filter((p) => p.active)
  const [picked, setPicked] = useState<string[]>(eligible.filter((p) => p.creditAccess).map((p) => p.id))
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  const list = eligible.filter((p) => !q || p.name.toLowerCase().includes(q) || p.email.toLowerCase().includes(q))

  return (
    <Dialog
      title="Who can use credits"
      subtitle={`${num(pool)} credits are shared across your workspace. People you choose use them after their plan runs out.`}
      width={520}
      onClose={onClose}
      footer={
        <>
          <span className="figures w-full text-sm text-grey-600 md:mr-auto md:w-auto">{picked.length} {picked.length === 1 ? 'person' : 'people'} selected</span>
          <button type="button" onClick={onClose} className={buttonQuiet}>Cancel</button>
          <button type="button" onClick={() => onSave(picked)} className={buttonPrimary}>Save access</button>
        </>
      }
    >
      <div className="flex flex-col gap-[8px]">
        <label className="flex h-[40px] items-center gap-[10px] rounded-[var(--radius-control)] border border-solid border-rule px-[12px] text-grey-500 focus-within:border-grey-400">
          <Search size={16} className="shrink-0" aria-hidden />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name or email" aria-label="Search people" className="w-full min-w-0 bg-transparent text-sm text-grey-900 outline-none placeholder:text-grey-500" />
        </label>
        <ul className="max-h-[300px] divide-y divide-rule overflow-y-auto rounded-[var(--radius-card)] border border-solid border-rule">
          {list.map((p) => (
            <li key={p.id}>
              <label className="flex cursor-pointer items-center gap-[12px] px-[14px] py-[8px] hover:bg-grey-50">
                <input type="checkbox" checked={picked.includes(p.id)} onChange={() => setPicked(picked.includes(p.id) ? picked.filter((x) => x !== p.id) : [...picked, p.id])} className="size-[16px] accent-grey-900" />
                <Avatar name={initials(p.name)} />
                <span className="min-w-0 flex-1 truncate text-sm text-grey-950">{p.name}</span>
                {p.creditsUsed > 0 && <span className="figures shrink-0 text-xs text-grey-500">{num(p.creditsUsed)} used</span>}
              </label>
            </li>
          ))}
          {list.length === 0 && <li className="px-[14px] py-[20px] text-center text-sm text-grey-500">No one matches.</li>}
        </ul>
      </div>
    </Dialog>
  )
}

export function ConfirmDialog({
  title,
  body,
  action,
  danger,
  onConfirm,
  onClose,
}: {
  title: string
  body: string
  action: string
  danger?: boolean
  onConfirm: () => void
  onClose: () => void
}) {
  return (
    <Dialog
      title={title}
      subtitle={body}
      width={440}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={buttonQuiet}>
            Cancel
          </button>
          <button type="button" onClick={onConfirm} className={danger ? buttonDanger : buttonPrimary}>
            {action}
          </button>
        </>
      }
    />
  )
}
