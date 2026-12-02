import { useMemo, useState } from 'react'
import { Check, Copy, Download, Eye, EyeOff, Laptop, Smartphone } from 'lucide-react'
import { Dialog, buttonDanger, buttonPrimary, buttonQuiet } from '../Dialog'
import { Card, Field, Row, StatusTag, Switch, outlineButton, quietButton, solidButton } from './parts'
import { RECOVERY_CODES, SETUP_KEY, accountInfo, initialSessions } from '../../../lib/account'
import { saveFile } from '../../../lib/invoicePdf'
import google from '../../../assets/icons/brand-google.svg'

function PasswordDialog({ onDone, onClose }: { onDone: () => void; onClose: () => void }) {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [again, setAgain] = useState('')
  const [show, setShow] = useState(false)
  const [tried, setTried] = useState(false)
  const type = show ? 'text' : 'password'
  const tooShort = next.length < 8
  const noMatch = next !== again

  return (
    <Dialog
      title="Change password"
      subtitle="Other devices stay signed in. You can sign them out afterwards."
      width={460}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={buttonQuiet}>Cancel</button>
          <button
            type="button"
            onClick={() => {
              setTried(true)
              if (current && !tooShort && !noMatch) onDone()
            }}
            className={buttonPrimary}
          >
            Change password
          </button>
        </>
      }
    >
      <Field label="Current password" type={type} autoComplete="current-password" value={current} onChange={setCurrent} error={tried && !current ? 'Enter your current password.' : undefined} />
      <Field label="New password" type={type} autoComplete="new-password" value={next} onChange={setNext} hint="At least 8 characters" error={tried && tooShort ? 'Use at least 8 characters.' : undefined} />
      <Field label="Repeat new password" type={type} autoComplete="new-password" value={again} onChange={setAgain} error={(tried || again) && noMatch && again.length >= next.length ? "These passwords don't match." : undefined} />
      <button type="button" onClick={() => setShow(!show)} aria-pressed={show} className="flex w-fit cursor-pointer items-center gap-[8px] text-sm text-grey-600 hover:text-grey-950">
        {show ? <EyeOff size={16} aria-hidden /> : <Eye size={16} aria-hidden />}
        {show ? 'Hide passwords' : 'Show passwords'}
      </button>
    </Dialog>
  )
}

/** A QR-shaped placeholder. The real one comes from the server with the secret. */
function SampleQr() {
  const cells = useMemo(() => {
    const out: [number, number][] = []
    let seed = 7
    const finder = (x: number, y: number, ox: number, oy: number) => x >= ox && x < ox + 7 && y >= oy && y < oy + 7
    for (let y = 0; y < 25; y++) {
      for (let x = 0; x < 25; x++) {
        seed = (seed * 31 + 11) % 257
        const corner = [[0, 0], [18, 0], [0, 18]].find(([ox, oy]) => finder(x, y, ox, oy))
        if (corner) {
          const [dx, dy] = [x - corner[0], y - corner[1]]
          if (dx === 0 || dx === 6 || dy === 0 || dy === 6 || (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4)) out.push([x, y])
        } else if (seed % 2 === 0) out.push([x, y])
      }
    }
    return out
  }, [])
  return (
    <svg viewBox="0 0 25 25" role="img" aria-label="QR code for your authenticator app" className="size-[148px] shrink-0 rounded-[var(--radius-control)] border border-solid border-rule bg-white p-[8px]">
      {cells.map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" className="fill-grey-950" />)}
    </svg>
  )
}

function RecoveryCodes({ onToast }: { onToast: (m: string) => void }) {
  return (
    <>
      <ul className="figures grid grid-cols-2 gap-[8px] rounded-[var(--radius-control)] bg-grey-50 p-[14px] text-sm text-grey-950">
        {RECOVERY_CODES.map((c) => <li key={c}>{c}</li>)}
      </ul>
      <div className="flex flex-wrap gap-[8px]">
        <button type="button" onClick={() => { navigator.clipboard?.writeText(RECOVERY_CODES.join('\n')); onToast('Recovery codes copied') }} className={outlineButton}>
          <Copy size={15} aria-hidden /> Copy
        </button>
        <button type="button" onClick={() => { saveFile('klax-recovery-codes.txt', RECOVERY_CODES.join('\n'), 'text/plain'); onToast('Recovery codes downloaded') }} className={outlineButton}>
          <Download size={15} aria-hidden /> Download
        </button>
      </div>
    </>
  )
}

/** Three steps: link the app, prove it works, keep the way back in. */
function TwoFactorDialog({ onDone, onClose, onToast }: { onDone: () => void; onClose: () => void; onToast: (m: string) => void }) {
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [code, setCode] = useState('')
  const [tried, setTried] = useState(false)
  const valid = /^\d{6}$/.test(code)

  if (step === 3) {
    return (
      <Dialog
        title="Save your recovery codes"
        subtitle="Step 3 of 3. If you lose your phone, each code lets you in once. We won't show them in full again."
        width={480}
        onClose={onDone}
        footer={<button type="button" onClick={onDone} className={buttonPrimary}>I've saved them</button>}
      >
        <RecoveryCodes onToast={onToast} />
      </Dialog>
    )
  }
  if (step === 2) {
    return (
      <Dialog
        title="Enter the code from your app"
        subtitle="Step 2 of 3. This confirms your authenticator app is linked."
        width={480}
        onClose={onClose}
        footer={
          <>
            <button type="button" onClick={() => setStep(1)} className={`${buttonQuiet} mr-auto`}>Back</button>
            <button
              type="button"
              onClick={() => {
                setTried(true)
                if (valid) setStep(3)
              }}
              className={buttonPrimary}
            >
              Verify
            </button>
          </>
        }
      >
        <Field label="6-digit code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="123456" value={code} onChange={(v) => setCode(v.replace(/\D/g, ''))} error={tried && !valid ? 'Enter all 6 digits.' : undefined} />
      </Dialog>
    )
  }
  return (
    <Dialog
      title="Turn on two-factor login"
      subtitle="Step 1 of 3. Scan this with an authenticator app, such as Google Authenticator or 1Password."
      width={520}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={buttonQuiet}>Cancel</button>
          <button type="button" onClick={() => setStep(2)} className={buttonPrimary}>Next</button>
        </>
      }
    >
      <div className="flex flex-wrap items-center gap-[20px]">
        <SampleQr />
        <div className="flex min-w-0 flex-1 basis-[180px] flex-col gap-[6px]">
          <p className="text-sm/[var(--leading-snug)] text-grey-600">Can't scan it? Type this key into the app:</p>
          <p className="figures text-sm font-medium break-words text-grey-950">{SETUP_KEY}</p>
          <button type="button" onClick={() => { navigator.clipboard?.writeText(SETUP_KEY.replace(/\s/g, '')); onToast('Key copied') }} className="flex w-fit cursor-pointer items-center gap-[6px] pt-[4px] text-sm font-medium text-grey-900 hover:text-grey-600">
            <Copy size={15} aria-hidden /> Copy key
          </button>
        </div>
      </div>
    </Dialog>
  )
}

function SimpleDialog({ title, body, action, danger, onConfirm, onClose }: { title: string; body: string; action: string; danger?: boolean; onConfirm: () => void; onClose: () => void }) {
  return (
    <Dialog
      title={title}
      subtitle={body}
      width={440}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={buttonQuiet}>Cancel</button>
          <button type="button" onClick={onConfirm} className={danger ? buttonDanger : buttonPrimary}>{action}</button>
        </>
      }
    />
  )
}

type Open = 'password' | 'setup2fa' | 'off2fa' | 'codes' | 'signoutAll' | { signout: string } | null

/** Account · Security. Keeping the account safe, most important control first. */
export function SecurityTab({ onToast }: { onToast: (m: string) => void }) {
  const [changed, setChanged] = useState(accountInfo.passwordChanged)
  const [twoFactor, setTwoFactor] = useState(false)
  const [googleLinked, setGoogleLinked] = useState(true)
  const [alerts, setAlerts] = useState(true)
  const [sessions, setSessions] = useState(initialSessions)
  const [open, setOpen] = useState<Open>(null)
  const others = sessions.filter((s) => !s.current)

  return (
    <div className="flex flex-col gap-[16px]">
      <Card title="Signing in">
        <Row label="Password" hint={`Last changed ${changed}`}>
          <div className="flex @2xl:justify-end">
            <button type="button" onClick={() => setOpen('password')} className={outlineButton}>Change password</button>
          </div>
        </Row>
        <Row label="Sign in with Google" hint={googleLinked ? 'Linked to your account' : 'Use your Google account instead of a password'}>
          <div className="flex flex-wrap items-center gap-[12px] @2xl:justify-end">
            <img src={google} alt="" width={18} height={18} />
            <button
              type="button"
              onClick={() => {
                setGoogleLinked(!googleLinked)
                onToast(googleLinked ? 'Google unlinked. Sign in with your password.' : 'Google linked')
              }}
              className={outlineButton}
            >
              {googleLinked ? 'Unlink' : 'Link Google'}
            </button>
          </div>
        </Row>
        <Row label="Email me about new sign-ins" hint="So you notice if it wasn't you">
          <div className="flex @2xl:justify-end">
            <Switch on={alerts} label="Email me about new sign-ins" onChange={() => setAlerts(!alerts)} />
          </div>
        </Row>
      </Card>

      <Card
        title="Two-factor login"
        sub="Asks for a code from your phone when you sign in, so a stolen password isn't enough."
        right={
          <div className="flex items-center gap-[12px]">
            <StatusTag on={twoFactor}>{twoFactor ? 'On' : 'Off'}</StatusTag>
            {!twoFactor && <button type="button" onClick={() => setOpen('setup2fa')} className={solidButton}>Turn on</button>}
          </div>
        }
      >
        {twoFactor ? (
          <>
            <Row label="Authenticator app" hint="Added today">
              <div className="flex @2xl:justify-end">
                <button type="button" onClick={() => setOpen('off2fa')} className={outlineButton}>Turn off</button>
              </div>
            </Row>
            <Row label="Recovery codes" hint={`${RECOVERY_CODES.length} left. Use one if you lose your phone.`}>
              <div className="flex @2xl:justify-end">
                <button type="button" onClick={() => setOpen('codes')} className={outlineButton}>View codes</button>
              </div>
            </Row>
          </>
        ) : (
          <p className="pt-[8px] pb-[12px] text-sm/[var(--leading-snug)] text-grey-600">Recommended for admins, because your account controls your team's plans and billing.</p>
        )}
      </Card>

      <Card
        title="Where you're signed in"
        sub="Don't recognise one? Sign it out and change your password."
        right={others.length > 0 ? <button type="button" onClick={() => setOpen('signoutAll')} className={outlineButton}>Sign out of other devices</button> : undefined}
      >
        <ul>
          {sessions.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center gap-[12px] border-b border-solid border-rule py-[12px] last:border-b-0">
              <span aria-hidden className="flex size-[36px] shrink-0 items-center justify-center rounded-[var(--radius-control)] bg-grey-50 text-grey-950">
                {s.device.includes('iPhone') ? <Smartphone size={17} strokeWidth={1.6} /> : <Laptop size={17} strokeWidth={1.6} />}
              </span>
              <div className="flex min-w-0 flex-1 basis-[160px] flex-col">
                <span className="text-sm/[var(--leading-relaxed)] font-medium text-grey-950">{s.device}</span>
                <span className="text-xs/[var(--leading-snug)] text-grey-500">{s.place} · {s.when}</span>
              </div>
              {s.current ? (
                <span className="flex items-center gap-[6px] text-sm text-success"><Check size={15} aria-hidden /> This device</span>
              ) : (
                <button type="button" onClick={() => setOpen({ signout: s.id })} aria-label={`Sign out ${s.device}`} className={quietButton}>Sign out</button>
              )}
            </li>
          ))}
        </ul>
      </Card>

      {open === 'password' && (
        <PasswordDialog
          onClose={() => setOpen(null)}
          onDone={() => {
            setChanged('today')
            setOpen(null)
            onToast('Password changed')
          }}
        />
      )}
      {open === 'setup2fa' && (
        <TwoFactorDialog
          onToast={onToast}
          onClose={() => setOpen(null)}
          onDone={() => {
            setTwoFactor(true)
            setOpen(null)
            onToast('Two-factor login is on')
          }}
        />
      )}
      {open === 'off2fa' && (
        <SimpleDialog
          title="Turn off two-factor login?"
          body="Your account will be protected by your password only."
          action="Turn off"
          danger
          onClose={() => setOpen(null)}
          onConfirm={() => {
            setTwoFactor(false)
            setOpen(null)
            onToast('Two-factor login is off')
          }}
        />
      )}
      {open === 'codes' && (
        <Dialog title="Recovery codes" subtitle="Each code lets you in once if you lose your phone. Keep them somewhere safe." width={480} onClose={() => setOpen(null)} footer={<button type="button" onClick={() => setOpen(null)} className={buttonPrimary}>Done</button>}>
          <RecoveryCodes onToast={onToast} />
        </Dialog>
      )}
      {open === 'signoutAll' && (
        <SimpleDialog
          title="Sign out of other devices?"
          body={`This signs you out on ${others.length} other ${others.length === 1 ? 'device' : 'devices'}. You'll stay signed in here.`}
          action="Sign out"
          onClose={() => setOpen(null)}
          onConfirm={() => {
            setSessions(sessions.filter((s) => s.current))
            setOpen(null)
            onToast('Signed out of other devices')
          }}
        />
      )}
      {open !== null && typeof open === 'object' && (
        <SimpleDialog
          title={`Sign out ${sessions.find((s) => s.id === open.signout)?.device}?`}
          body="That device will need to sign in again."
          action="Sign out"
          onClose={() => setOpen(null)}
          onConfirm={() => {
            setSessions(sessions.filter((s) => s.id !== open.signout))
            setOpen(null)
            onToast('Device signed out')
          }}
        />
      )}
    </div>
  )
}
