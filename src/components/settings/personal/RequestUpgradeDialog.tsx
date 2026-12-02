import { useState } from 'react'
import { Dialog, buttonPrimary, buttonQuiet } from '../Dialog'
import { PLAN_IDS, TEAM_PLANS, num, type PlanId } from '../../../lib/team'

export type RequestDraft = { kind: 'upgrade'; target: PlanId; note: string } | { kind: 'credits'; note: string }

function Choice({ on, title, hint, name, onSelect }: { on: boolean; title: string; hint: string; name: string; onSelect: () => void }) {
  return (
    <label className={`flex cursor-pointer items-start gap-[12px] rounded-[var(--radius-field)] border border-solid p-[14px] ${on ? 'border-grey-900' : 'border-rule hover:border-grey-200'}`}>
      <input type="radio" name={name} checked={on} onChange={onSelect} className="mt-[3px] size-[16px] shrink-0 accent-grey-900" />
      <span className="flex min-w-0 flex-col gap-[2px]">
        <span className="text-sm/[var(--leading-snug)] font-medium text-grey-950">{title}</span>
        <span className="figures text-xs/[var(--leading-snug)] text-grey-500">{hint}</span>
      </span>
    </label>
  )
}

/**
 * Ask the admin for more. People don't pay, so nothing here shows a price: each
 * choice says what it lets them do. What they're running out of is already chosen.
 */
export function RequestUpgradeDialog({ plan, hasAccess = false, reason, prefer, onSend, onClose }: { plan: PlanId | null; hasAccess?: boolean; reason: string; prefer: 'upgrade' | 'credits'; onSend: (d: RequestDraft) => void; onClose: () => void }) {
  const above = PLAN_IDS.filter((id) => !plan || PLAN_IDS.indexOf(id) > PLAN_IDS.indexOf(plan))
  const [kind, setKind] = useState<'upgrade' | 'credits'>(above.length ? prefer : 'credits')
  const [target, setTarget] = useState<PlanId | undefined>(above[0])
  const [note, setNote] = useState('')

  return (
    <Dialog
      title="Ask your admin for more"
      subtitle="They'll get an email and see this in Klax. You'll hear back here."
      width={520}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={buttonQuiet}>Cancel</button>
          <button
            type="button"
            onClick={() => {
              if (kind === 'upgrade' && target) onSend({ kind, target, note: note.trim() })
              else onSend({ kind: 'credits', note: note.trim() })
            }}
            className={buttonPrimary}
          >
            Send request
          </button>
        </>
      }
    >
      <fieldset className="flex flex-col gap-[8px]">
        <legend className="pb-[8px] text-sm font-medium text-grey-950">What do you need?</legend>
        {above.length > 0 && <Choice name="ask-kind" on={kind === 'upgrade'} title={plan ? 'A bigger plan' : 'A plan'} hint="More credits every day and month" onSelect={() => setKind('upgrade')} />}
        <Choice name="ask-kind" on={kind === 'credits'} title={hasAccess ? 'More shared credits' : 'Access to shared credits'} hint={hasAccess ? 'Ask your admin to buy more for the team' : "Use your team's credits after your plan runs out"} onSelect={() => setKind('credits')} />
      </fieldset>

      {kind === 'upgrade' && target && (
        <fieldset className="flex flex-col gap-[8px]">
          <legend className="pb-[8px] text-sm font-medium text-grey-950">Which plan?</legend>
          {above.map((id) => (
            <Choice key={id} name="ask-plan" on={target === id} title={TEAM_PLANS[id].name} hint={`${num(TEAM_PLANS[id].dailyCredits)} credits a day · ${num(TEAM_PLANS[id].monthlyCredits)} a month`} onSelect={() => setTarget(id)} />
          ))}
        </fieldset>
      )}

      <label className="flex flex-col gap-[6px]">
        <span className="text-sm font-medium text-grey-950">Add a note <span className="font-normal text-grey-500">(optional)</span></span>
        <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="What are you working on?" className="resize-none rounded-[var(--radius-field)] border border-solid border-rule px-[14px] py-[10px] text-sm text-grey-950 outline-none placeholder:text-grey-500 focus:border-grey-400" />
        <span className="text-xs/[var(--leading-snug)] text-grey-500">Your admin also sees: {reason}</span>
      </label>
    </Dialog>
  )
}
