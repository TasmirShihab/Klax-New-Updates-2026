import { useState } from 'react'
import { Dialog, buttonPrimary, buttonQuiet } from '../Dialog'
import { PLANS, formatCredits, type PlanId } from '../../../lib/plans'
import { orgInfo } from '../../../lib/org'

const SAMPLE = 'leila.haddad@selise.ch, ben.ito@selise.ch'

/** Split pasted addresses on commas, spaces or new lines; keep the valid ones. */
function parse(text: string) {
  return text
    .split(/[\s,;]+/)
    .map((s) => s.trim())
    .filter((s) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s))
}

/**
 * Admin · Add people. Paste addresses, pick the package they start on, and see
 * what it adds to the bill before anyone is invited.
 */
export function AddPeopleDialog({ onInvite, onClose }: { onInvite: (emails: string[], plan: PlanId) => void; onClose: () => void }) {
  const [text, setText] = useState(SAMPLE)
  const [plan, setPlan] = useState<PlanId>('starter')
  const emails = parse(text)
  const cost = emails.length * PLANS[plan].price

  return (
    <Dialog
      title="Add people"
      subtitle={`They'll get an email invite to join ${orgInfo.name} on Klax.`}
      width={600}
      onClose={onClose}
      footer={
        <>
          <span className="mr-auto text-sm text-grey-600">
            {emails.length > 0 ? (
              <>
                Adds <span className="figures font-medium text-grey-950">CHF {cost}</span> a month from {orgInfo.nextCharge}
              </>
            ) : (
              'Add at least one email address'
            )}
          </span>
          <button type="button" onClick={onClose} className={buttonQuiet}>
            Cancel
          </button>
          <button type="button" disabled={emails.length === 0} onClick={() => onInvite(emails, plan)} className={buttonPrimary}>
            Invite {emails.length || ''} {emails.length === 1 ? 'person' : 'people'}
          </button>
        </>
      }
    >
      <label className="flex flex-col gap-[8px]">
        <span className="text-sm font-medium text-grey-950">Email addresses</span>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={3}
          placeholder="name@company.com, another@company.com"
          className="resize-none rounded-[var(--radius-field)] border border-solid border-rule px-[14px] py-[10px] text-sm text-grey-900 outline-none placeholder:text-grey-500 focus:border-grey-400"
        />
        <span className="text-xs text-grey-500">Separate with commas or new lines · {emails.length} found</span>
      </label>

      <fieldset className="flex flex-col gap-[8px]">
        <legend className="pb-[8px] text-sm font-medium text-grey-950">Package to start on</legend>
        <div className="grid grid-cols-3 gap-[8px]">
          {(Object.keys(PLANS) as PlanId[]).map((id) => {
            const p = PLANS[id]
            const on = plan === id
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setPlan(id)}
                className={`flex cursor-pointer flex-col gap-[6px] rounded-[var(--radius-card)] border border-solid p-[14px] text-left ${on ? 'border-grey-900' : 'border-rule hover:border-grey-200'}`}
              >
                <span className="text-sm font-medium text-grey-950">{p.name}</span>
                <span className="figures text-sm text-grey-900">
                  CHF {p.price} <span className="text-xs text-grey-500">/ month</span>
                </span>
                <span className="figures text-xs text-grey-500">
                  {formatCredits(p.dailyCredits)} a day · {formatCredits(p.monthlyCredits)} a month
                </span>
              </button>
            )
          })}
        </div>
        <span className="text-xs text-grey-500">You can change anyone's package later.</span>
      </fieldset>
    </Dialog>
  )
}
