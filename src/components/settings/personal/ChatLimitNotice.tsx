import { useState } from 'react'
import { AlertCircle, Check } from 'lucide-react'
import { DAILY_RENEWS } from '../../../lib/personalUsage'
import { RequestUpgradeDialog } from './RequestUpgradeDialog'

/**
 * Above the composer when someone is out of credits: the moment they feel it, so
 * asking for more takes one click and never means leaving the chat.
 */
export function ChatLimitNotice() {
  const [open, setOpen] = useState(false)
  const [sent, setSent] = useState(false)

  return (
    <>
      <div role="status" className={`mb-[12px] flex w-full flex-wrap items-center justify-between gap-x-[16px] gap-y-[8px] rounded-[var(--radius-card)] px-[16px] py-[10px] ${sent ? 'bg-grey-100' : 'bg-alert-tint'}`}>
        {sent ? (
          <p className="flex items-center gap-[8px] text-sm/[var(--leading-snug)] text-grey-800">
            <Check size={16} className="shrink-0" aria-hidden /> Request sent. We'll tell you here when your admin answers.
          </p>
        ) : (
          <>
            <p className="flex min-w-0 flex-1 basis-[240px] items-start gap-[8px] text-sm/[var(--leading-snug)] text-alert">
              <AlertCircle size={16} className="mt-[1px] shrink-0" aria-hidden />
              You've used today's credits. They renew {DAILY_RENEWS}.
            </p>
            <button type="button" onClick={() => setOpen(true)} className="flex h-[34px] shrink-0 cursor-pointer items-center rounded-[var(--radius-pill)] border border-solid border-grey-900 bg-surface px-[14px] text-sm font-medium text-grey-950 hover:bg-grey-100">
              Request more
            </button>
          </>
        )}
      </div>
      {open && (
        <RequestUpgradeDialog
          plan="starter"
          reason="Reached daily limit"
          prefer="credits"
          onClose={() => setOpen(false)}
          onSend={() => {
            setOpen(false)
            setSent(true)
          }}
        />
      )}
    </>
  )
}
