import { useState } from 'react'
import { member } from '../../lib/plans'
import avatar from '../../assets/img/avatar-james.png'

/** A titled block of settings, separated by a hairline like Claude's. */
function Group({ title, first = false, children }: { title: string; first?: boolean; children: React.ReactNode }) {
  return (
    <section className={`flex flex-col gap-[16px] ${first ? '' : 'border-t border-solid border-rule pt-[24px]'}`}>
      <h3 className="text-sm font-medium text-grey-950">{title}</h3>
      {children}
    </section>
  )
}

/** One setting: what it is on the left, its control on the right. */
function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-[24px]">
      <div className="flex flex-col">
        <span className="text-sm/[var(--leading-relaxed)] text-grey-900">{label}</span>
        {hint && <span className="text-xs/[var(--leading-snug)] text-grey-500">{hint}</span>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  )
}

function Toggle({ label, defaultOn = true }: { label: string; defaultOn?: boolean }) {
  const [on, setOn] = useState(defaultOn)
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => setOn(!on)}
      className={`relative h-[24px] w-[42px] cursor-pointer rounded-[var(--radius-pill)] transition-colors ${on ? 'bg-grey-900' : 'bg-grey-200'}`}
    >
      <span className={`absolute top-[3px] size-[18px] rounded-[var(--radius-pill)] bg-white shadow-[var(--shadow-resting)] transition-[left] ${on ? 'left-[21px]' : 'left-[3px]'}`} />
    </button>
  )
}

const field =
  'h-[40px] w-[280px] rounded-[var(--radius-field)] border border-solid border-rule bg-surface px-[14px] text-sm text-grey-900 outline-none focus:border-grey-400'

/**
 * Member · General. Who you are, the organisation you belong to and who runs
 * it, and the two notifications that matter to the request flow.
 */
export function GeneralSection() {
  const [name, setName] = useState(member.name)
  const [callMe, setCallMe] = useState(member.firstName)

  return (
    <div className="flex flex-col gap-[24px]">
      <h2 className="pr-[40px] text-[22px]/[var(--leading-snug)] font-medium text-grey-950">General</h2>

      <Group title="Profile" first>
        <div className="flex items-center gap-[16px]">
          <img src={avatar} alt="" className="size-[56px] rounded-[var(--radius-pill)] object-cover" />
          <button type="button" className="h-[34px] cursor-pointer rounded-[var(--radius-pill)] border border-solid border-rule px-[14px] text-sm font-medium text-grey-900 hover:bg-grey-50">
            Change photo
          </button>
        </div>
        <Row label="Full name">
          <input aria-label="Full name" value={name} onChange={(e) => setName(e.target.value)} className={field} />
        </Row>
        <Row label="What should Buddy call you?" hint="Used in greetings">
          <input aria-label="What should Buddy call you?" value={callMe} onChange={(e) => setCallMe(e.target.value)} className={field} />
        </Row>
        <Row label="Email" hint="Managed by your organisation">
          <span className="block w-[280px] text-sm text-grey-600">{member.email}</span>
        </Row>
        <Row label="Language">
          <select aria-label="Language" className={`${field} cursor-pointer`} defaultValue="en">
            <option value="en">English</option>
            <option value="de">Deutsch</option>
          </select>
        </Row>
      </Group>

      <Group title="Organisation">
        <Row label={member.org} hint={`You're a ${member.role.toLowerCase()}`}>
          <span className="rounded-[var(--radius-pill)] border border-solid border-rule px-[10px] py-[2px] text-xs font-medium text-grey-600">{member.role}</span>
        </Row>
        <Row label="Your admin" hint="Approves requests for credits and packages">
          <span className="block w-[280px] text-sm text-grey-900">{member.admin}</span>
        </Row>
      </Group>

      <Group title="Notifications">
        <Row label="When my admin replies to a request" hint="By email and in Klax">
          <Toggle label="Notify me when my admin replies" />
        </Row>
        <Row label="When I've used 80% of a limit" hint="So you can ask before you run out">
          <Toggle label="Warn me at 80% of a limit" />
        </Row>
      </Group>

      <Group title="Account">
        <Row label="Log out of all devices">
          <button type="button" className="h-[34px] cursor-pointer rounded-[var(--radius-pill)] border border-solid border-rule px-[14px] text-sm font-medium text-grey-900 hover:bg-grey-50">
            Log out
          </button>
        </Row>
        <p className="text-xs/[var(--leading-snug)] text-grey-500">
          To leave {member.org} or delete your account, ask {member.admin}.
        </p>
      </Group>
    </div>
  )
}
