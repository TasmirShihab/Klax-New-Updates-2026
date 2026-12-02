import { useRef, useState } from 'react'
import { Dialog, buttonPrimary, buttonQuiet } from '../Dialog'
import { Card, Field, Row, StatusTag, outlineButton, quietButton, selectClass, inputClass, solidButton } from './parts'
import { LANGUAGES, TIME_ZONES, accountInfo } from '../../../lib/account'
import { ME_ID, TEAM_PLANS, initials, workspace } from '../../../lib/team'
import type { TeamState } from '../../../lib/useTeamState'
import { useScope } from '../scope'
import photo from '../../../assets/img/avatar-james.png'

const MAX_PHOTO_MB = 5
const isEmail = (s: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s)

function ChangeEmailDialog({ current, onSend, onClose }: { current: string; onSend: (email: string) => void; onClose: () => void }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [tried, setTried] = useState(false)
  const bad = !isEmail(email) ? 'Enter a valid email address.' : email.toLowerCase() === current ? 'This is already your email.' : ''

  return (
    <Dialog
      title="Change your email"
      subtitle="We'll send a link to the new address. Your email stays the same until you open it."
      width={480}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={buttonQuiet}>Cancel</button>
          <button
            type="button"
            onClick={() => {
              setTried(true)
              if (!bad && password) onSend(email)
            }}
            className={buttonPrimary}
          >
            Send link
          </button>
        </>
      }
    >
      <Field label="New email" type="email" autoComplete="email" value={email} onChange={setEmail} error={tried ? bad : undefined} />
      <Field label="Current password" type="password" autoComplete="current-password" value={password} onChange={setPassword} error={tried && !password ? 'Enter your password to confirm it\'s you.' : undefined} />
    </Dialog>
  )
}

function DeleteDialog({ onClose, onTeams }: { onClose: () => void; onTeams: () => void }) {
  return (
    <Dialog
      title="You can't delete this account yet"
      subtitle={`You're the only admin of ${workspace}. Make someone else an admin first, so your team isn't left without one.`}
      width={460}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={buttonQuiet}>Close</button>
          <button type="button" onClick={onTeams} className={buttonPrimary}>Go to Teams</button>
        </>
      }
    />
  )
}

/** Account · Profile. Who you are in Klax, and the workspace you belong to. */
export function ProfileTab({ team, onToast, onGoTo }: { team: TeamState; onToast: (m: string) => void; onGoTo: (page: 'teams' | 'billing' | 'integrations') => void }) {
  const { scope } = useScope()
  const me = team.people.find((p) => p.id === ME_ID)!
  const planName = me.plan ? TEAM_PLANS[me.plan].name : 'No plan yet'
  const waiting = team.requests.some((r) => r.personId === ME_ID && r.status === 'open')
  const saved = useRef({ name: accountInfo.name, jobTitle: accountInfo.jobTitle, language: accountInfo.language, timeZone: accountInfo.timeZone })
  const [draft, setDraft] = useState(saved.current)
  const [picture, setPicture] = useState<string | null>(photo)
  const [pictureError, setPictureError] = useState('')
  const [email] = useState(accountInfo.email)
  const [pendingEmail, setPendingEmail] = useState('')
  const [dialog, setDialog] = useState<'email' | 'delete' | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  const dirty = (Object.keys(draft) as (keyof typeof draft)[]).some((k) => draft[k] !== saved.current[k])
  const nameMissing = !draft.name.trim()

  function onFile(file?: File) {
    if (!file) return
    if (!['image/png', 'image/jpeg'].includes(file.type)) return setPictureError('Use a PNG or JPG image.')
    if (file.size > MAX_PHOTO_MB * 1024 * 1024) return setPictureError(`Use an image under ${MAX_PHOTO_MB} MB.`)
    setPictureError('')
    setPicture(URL.createObjectURL(file))
    onToast('Profile picture updated')
  }

  return (
    <div className="flex flex-col gap-[16px]">
      <section className="flex flex-wrap items-center gap-[16px] rounded-[var(--radius-card)] border border-solid border-rule bg-surface p-[16px] md:px-[24px] md:py-[20px]">
        {picture ? (
          <img src={picture} alt="Your profile" className="size-[72px] shrink-0 rounded-[var(--radius-pill)] object-cover" />
        ) : (
          <span aria-label="No profile picture" role="img" className="flex size-[72px] shrink-0 items-center justify-center rounded-[var(--radius-pill)] bg-grey-50 text-[length:var(--text-lg)] font-medium text-grey-950">{initials(draft.name || accountInfo.name)}</span>
        )}
        <div className="flex min-w-0 flex-1 basis-[200px] flex-col gap-[2px]">
          <h2 className="text-base/[var(--leading-snug)] font-medium text-grey-950">Profile picture</h2>
          <p className={`text-sm/[var(--leading-snug)] ${pictureError ? 'text-alert' : 'text-grey-500'}`} role={pictureError ? 'alert' : undefined}>
            {pictureError || `PNG or JPG, up to ${MAX_PHOTO_MB} MB. Your team sees this.`}
          </p>
        </div>
        <div className="flex items-center gap-[4px]">
          <input ref={fileInput} type="file" accept="image/png,image/jpeg" aria-label="Upload profile picture" className="hidden" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = '' }} />
          <button type="button" onClick={() => fileInput.current?.click()} className={outlineButton}>Upload photo</button>
          {picture && <button type="button" onClick={() => { setPicture(null); onToast('Profile picture removed') }} className={quietButton}>Remove</button>}
        </div>
      </section>

      <Card
        title="Your details"
        footer={
          dirty ? (
            <>
              <button type="button" onClick={() => setDraft(saved.current)} className={quietButton}>Cancel</button>
              <button
                type="button"
                disabled={nameMissing}
                onClick={() => {
                  saved.current = draft
                  setDraft({ ...draft })
                  onToast('Your details are saved')
                }}
                className={solidButton}
              >
                Save changes
              </button>
            </>
          ) : undefined
        }
      >
        <Row label="Full name" htmlFor="acc-name" hint={nameMissing ? <span className="text-alert">Enter your name.</span> : 'Shown to your team'}>
          <input id="acc-name" autoComplete="name" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className={inputClass} />
        </Row>
        <Row label="Email" hint="You sign in with this, and it's where we send updates">
          <div className="flex flex-wrap items-center justify-between gap-[8px]">
            <span className="flex min-w-0 flex-wrap items-center gap-[8px] text-sm text-grey-950">
              <span className="min-w-0 break-all">{email}</span>
              <StatusTag on>Verified</StatusTag>
            </span>
            <button type="button" onClick={() => setDialog('email')} className={outlineButton}>Change</button>
          </div>
          {pendingEmail && (
            <p className="mt-[8px] flex flex-wrap items-center gap-x-[8px] rounded-[var(--radius-control)] bg-caution-tint px-[12px] py-[8px] text-xs/[var(--leading-snug)] text-caution">
              <span className="min-w-0 break-all">Open the link we sent to {pendingEmail} to finish.</span>
              <button type="button" onClick={() => onToast(`Link sent again to ${pendingEmail}`)} className="cursor-pointer font-medium underline underline-offset-2">Resend</button>
              <button type="button" onClick={() => setPendingEmail('')} className="cursor-pointer font-medium underline underline-offset-2">Cancel</button>
            </p>
          )}
        </Row>
        <Row label="Job title" htmlFor="acc-title" hint="Helps Buddy understand your work">
          <input id="acc-title" autoComplete="organization-title" value={draft.jobTitle} onChange={(e) => setDraft({ ...draft, jobTitle: e.target.value })} className={inputClass} />
        </Row>
        <Row label="Language" htmlFor="acc-lang" hint="For Klax menus and emails">
          <select id="acc-lang" value={draft.language} onChange={(e) => setDraft({ ...draft, language: e.target.value })} className={selectClass}>
            {LANGUAGES.map((l) => <option key={l}>{l}</option>)}
          </select>
        </Row>
        <Row label="Time zone" htmlFor="acc-zone" hint="For limits, schedules and dates">
          <select id="acc-zone" value={draft.timeZone} onChange={(e) => setDraft({ ...draft, timeZone: e.target.value })} className={selectClass}>
            {TIME_ZONES.map((z) => <option key={z}>{z}</option>)}
          </select>
        </Row>
      </Card>

      <Card title="Your workspace">
        <Row label={workspace} hint={`Member since ${accountInfo.memberSince}`}>
          <div className="@2xl:flex @2xl:justify-end"><StatusTag>{accountInfo.role}</StatusTag></div>
        </Row>
        <Row label="Your plan" hint="Sets your own daily and monthly limits">
          <div className="flex flex-wrap items-center justify-between gap-[8px] @2xl:justify-end @2xl:gap-[16px]">
            <span className="text-sm text-grey-950">{planName}</span>
            {scope === 'org' ? (
              <button type="button" onClick={() => onGoTo('billing')} className={outlineButton}>View plans</button>
            ) : waiting ? (
              <StatusTag>Request sent</StatusTag>
            ) : (
              <button type="button" onClick={() => team.setRequestOpen(true)} className={outlineButton}>Request upgrade</button>
            )}
          </div>
        </Row>
      </Card>

      <Card
        title="Delete account"
        sub="Permanently removes your account, your chats and your agents."
        right={<button type="button" onClick={() => setDialog('delete')} className="flex h-[38px] shrink-0 cursor-pointer items-center rounded-[var(--radius-pill)] border border-solid border-alert bg-surface px-[16px] text-sm font-medium text-alert hover:bg-alert-tint">Delete account</button>}
      />

      {dialog === 'email' && (
        <ChangeEmailDialog
          current={email}
          onClose={() => setDialog(null)}
          onSend={(next) => {
            setPendingEmail(next)
            setDialog(null)
            onToast(`Link sent to ${next}`)
          }}
        />
      )}
      {dialog === 'delete' && <DeleteDialog onClose={() => setDialog(null)} onTeams={() => { setDialog(null); onGoTo('teams') }} />}
    </div>
  )
}
