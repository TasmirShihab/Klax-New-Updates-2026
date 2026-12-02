import { useState } from 'react'
import { Check, ChevronRight, Loader2, RotateCcw } from 'lucide-react'
import { ring } from './Menu'
import type { IntegrationRequest } from '../../lib/agentChat'

export type Decision = 'pending' | 'connecting' | 'connected' | 'rejected'

const STROKE = 1.6
const pill = `flex h-[32px] shrink-0 cursor-pointer items-center justify-center gap-[6px] rounded-[var(--radius-pill)] px-[16px] text-xs font-medium whitespace-nowrap transition-colors duration-150 ${ring}`

/**
 * One app Scout is asking to use. The user decides per app — Connect or Reject
 * — and the card keeps the answer on show rather than disappearing, so the
 * thread still says what was agreed. Either answer can be taken back.
 */
export function ConnectionCard({ app, decision, onDecide }: { app: IntegrationRequest; decision: Decision; onDecide: (d: Decision) => void }) {
  const [open, setOpen] = useState(!!app.terms)
  const termsId = `terms-${app.id}`
  const expanded = !!app.terms && open

  const actions =
    decision === 'connected' ? (
      <div className="flex items-center gap-[8px]">
        <span className="flex h-[32px] items-center gap-[6px] rounded-[var(--radius-pill)] bg-success-tint px-[12px] text-xs font-medium text-success">
          <Check size={14} strokeWidth={2} aria-hidden />
          Connected
        </span>
        <button type="button" onClick={() => onDecide('pending')} className={`${pill} px-[10px] text-grey-600 hover:bg-grey-50 hover:text-grey-950`}>
          Disconnect
        </button>
      </div>
    ) : decision === 'rejected' ? (
      <div className="flex items-center gap-[8px]">
        <span className="flex h-[32px] items-center rounded-[var(--radius-pill)] bg-grey-50 px-[12px] text-xs font-medium text-grey-600">Not connected</span>
        <button type="button" onClick={() => onDecide('pending')} className={`${pill} px-[10px] text-grey-600 hover:bg-grey-50 hover:text-grey-950`}>
          <RotateCcw size={14} strokeWidth={STROKE} aria-hidden />
          Undo
        </button>
      </div>
    ) : (
      <div className="flex items-center gap-[4px]">
        <button type="button" disabled={decision === 'connecting'} onClick={() => onDecide('rejected')} className={`${pill} border border-solid border-grey-200 bg-surface text-grey-950 hover:bg-grey-50 disabled:cursor-not-allowed disabled:opacity-50`}>
          Reject
        </button>
        <button type="button" disabled={decision === 'connecting'} onClick={() => onDecide('connecting')} aria-label={`Connect ${app.name}`} className={`${pill} min-w-[88px] bg-grey-950 text-white hover:bg-grey-800 disabled:cursor-progress`}>
          {decision === 'connecting' ? (
            <>
              <Loader2 size={14} className="animate-spin motion-reduce:animate-none" aria-hidden />
              Connecting
            </>
          ) : (
            'Connect'
          )}
        </button>
      </div>
    )

  return (
    <li
      className={`rounded-[var(--radius-field)] border border-solid bg-surface p-[16px] shadow-[var(--shadow-resting)] transition-colors duration-200 @xl/main:p-[20px] ${
        decision === 'rejected' ? 'border-rule bg-canvas' : decision === 'connected' ? 'border-rule-strong' : 'border-rule'
      }`}
    >
      <div className="flex flex-wrap items-center gap-x-[16px] gap-y-[12px]">
        <div className="flex min-w-0 flex-[1_1_260px] items-start gap-[14px]">
          {app.tiled ? (
            <span className="flex size-[26px] shrink-0 items-center justify-center rounded-[var(--radius-xs)] border border-solid border-rule bg-surface">
              <img src={app.logo} alt="" width={20} height={20} className="size-[20px] object-contain" />
            </span>
          ) : (
            <img src={app.logo} alt="" width={26} height={26} className="size-[26px] shrink-0" />
          )}
          <div className="flex min-w-0 flex-col gap-[2px]">
            <h4 className="text-sm/[var(--leading-relaxed)] font-medium text-grey-950">{app.name}</h4>
            <p className={`text-sm/[var(--leading-snug)] ${decision === 'rejected' ? 'text-grey-500' : 'text-grey-900'}`}>{app.does}</p>
          </div>
        </div>
        {!expanded && <div className="ml-auto">{actions}</div>}
      </div>

      {app.terms && (
        <div className="mt-[14px] @xl/main:pl-[40px]">
          <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls={termsId} className={`-ml-[4px] flex cursor-pointer items-start gap-[4px] rounded-[var(--radius-xs)] py-[2px] pr-[6px] pl-[4px] text-left text-sm/[var(--leading-snug)] text-grey-950 transition-colors hover:bg-grey-50 ${ring}`}>
            <ChevronRight size={16} strokeWidth={STROKE} aria-hidden className={`mt-[2px] shrink-0 text-grey-600 transition-transform duration-200 ease-[var(--ease-out-expo)] ${open ? 'rotate-90' : ''}`} />
            {app.terms.lead}
          </button>
          <p id={termsId} hidden={!open} className="mt-[12px] max-w-[64ch] text-xs/[var(--leading-relaxed)] text-grey-500">
            {app.terms.body.map((part, i) => {
              if (typeof part === 'string') return <span key={i}>{part}</span>
              const link = app.terms!.links.find((l) => l.label === part.strong)
              return (
                <a key={i} href={link?.href} target="_blank" rel="noreferrer noopener" className={`text-link underline decoration-1 underline-offset-2 hover:decoration-2 ${ring}`}>
                  {part.strong}
                </a>
              )
            })}
          </p>
        </div>
      )}

      {expanded && <div className="mt-[16px] flex justify-end">{actions}</div>}
    </li>
  )
}
