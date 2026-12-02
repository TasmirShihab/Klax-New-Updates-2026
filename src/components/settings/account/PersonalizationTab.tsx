import { useId, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { Dialog, buttonDanger, buttonQuiet } from '../Dialog'
import { Card, ChoicePills, Row, Switch, inputClass, outlineButton, quietButton, selectClass, solidButton } from './parts'
import { LENGTHS, REPLY_LANGUAGES, TONES, initialMemories, initialPersonal, sampleReply, type Personal } from '../../../lib/account'
import buddy from '../../../assets/img/buddy.svg'

const MAX_TEXT = 1500

function LongText({ label, hint, placeholder, value, onChange }: { label: string; hint: string; placeholder: string; value: string; onChange: (v: string) => void }) {
  const id = useId()
  return (
    <div className="flex flex-col gap-[6px] border-b border-solid border-rule py-[14px] last:border-b-0">
      <label htmlFor={id} className="text-sm/[var(--leading-snug)] font-medium text-grey-950">{label}</label>
      <span className="text-xs/[var(--leading-snug)] text-grey-500">{hint}</span>
      <textarea id={id} rows={3} maxLength={MAX_TEXT} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className="mt-[4px] resize-y rounded-[var(--radius-field)] border border-solid border-rule bg-surface px-[14px] py-[10px] text-sm/[var(--leading-snug)] text-grey-950 outline-none placeholder:text-grey-500 focus:border-grey-400" />
      <span className="figures self-end text-xs text-grey-500">{value.length} / {MAX_TEXT}</span>
    </div>
  )
}

/**
 * Account · Personalization. How Buddy works with you. The preview answers
 * "what will this actually do?" as each choice changes.
 */
export function PersonalizationTab({ onToast }: { onToast: (m: string) => void }) {
  const saved = useRef<Personal>(initialPersonal)
  const [draft, setDraft] = useState(saved.current)
  const [remember, setRemember] = useState(true)
  const [memories, setMemories] = useState(initialMemories)
  const [clearing, setClearing] = useState(false)
  const set = <K extends keyof Personal>(key: K, value: Personal[K]) => setDraft((d) => ({ ...d, [key]: value }))
  const dirty = (Object.keys(draft) as (keyof Personal)[]).some((k) => draft[k] !== saved.current[k])

  return (
    <div className="@container">
      <div className="grid grid-cols-1 items-start gap-[16px] @4xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-[16px]">
          <Card
            title="How Buddy talks to you"
            sub="Your agents follow this too, unless their own instructions say otherwise."
            footer={
              dirty ? (
                <>
                  <button type="button" onClick={() => setDraft(saved.current)} className={quietButton}>Cancel</button>
                  <button
                    type="button"
                    onClick={() => {
                      saved.current = draft
                      setDraft({ ...draft })
                      onToast('Your preferences are saved')
                    }}
                    className={solidButton}
                  >
                    Save changes
                  </button>
                </>
              ) : undefined
            }
          >
            <Row label="What should Buddy call you?" htmlFor="per-name">
              <input id="per-name" value={draft.callMe} onChange={(e) => set('callMe', e.target.value)} className={inputClass} />
            </Row>
            <Row label="Tone">
              <ChoicePills label="Tone" options={TONES} value={draft.tone} onChange={(v) => set('tone', v)} />
            </Row>
            <Row label="Length of replies">
              <ChoicePills label="Length of replies" options={LENGTHS} value={draft.length} onChange={(v) => set('length', v)} />
            </Row>
            <Row label="Reply language" htmlFor="per-lang">
              <select id="per-lang" value={draft.replyLanguage} onChange={(e) => set('replyLanguage', e.target.value)} className={selectClass}>
                {REPLY_LANGUAGES.map((l) => <option key={l}>{l}</option>)}
              </select>
            </Row>
            <LongText label="About you" hint="What Buddy should know about you and your work" placeholder="For example: I manage a sales team of 12." value={draft.about} onChange={(v) => set('about', v)} />
            <LongText label="Your instructions" hint="Anything Buddy should always do" placeholder="For example: Start long answers with a short summary." value={draft.instructions} onChange={(v) => set('instructions', v)} />
          </Card>

          <Card
            title="Memory"
            sub="Buddy can remember useful details from your chats, so you don't have to repeat them."
            right={<Switch on={remember} label="Let Buddy remember details from my chats" onChange={() => { setRemember(!remember); onToast(remember ? 'Buddy will stop remembering new details' : 'Buddy will remember useful details') }} />}
          >
            {memories.length > 0 ? (
              <>
                <ul>
                  {memories.map((m) => (
                    <li key={m.id} className="flex items-center gap-[12px] border-b border-solid border-rule py-[8px] last:border-b-0">
                      <span className="min-w-0 flex-1 text-sm/[var(--leading-snug)] text-grey-950">{m.text}</span>
                      <button type="button" aria-label={`Forget: ${m.text}`} title="Forget this" onClick={() => { setMemories(memories.filter((x) => x.id !== m.id)); onToast('Buddy forgot that') }} className="flex size-[36px] shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-control)] text-grey-500 hover:bg-grey-100 hover:text-grey-950">
                        <X size={16} aria-hidden />
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="pt-[4px] pb-[8px]">
                  <button type="button" onClick={() => setClearing(true)} className={outlineButton}>Forget everything</button>
                </div>
              </>
            ) : (
              <p className="pt-[8px] pb-[12px] text-sm text-grey-500">Buddy hasn't saved anything yet.</p>
            )}
          </Card>
        </div>

        <aside aria-label="Preview" className="flex flex-col gap-[14px] rounded-[var(--radius-card)] border border-solid border-rule bg-surface p-[20px] @4xl:sticky @4xl:top-[24px]">
          <h2 className="text-sm font-medium text-grey-600">Preview</h2>
          <p className="ml-auto w-fit max-w-[90%] rounded-[var(--radius-card)] bg-grey-100 px-[14px] py-[10px] text-sm/[var(--leading-snug)] text-grey-950">How did sales go last week?</p>
          <div className="flex items-start gap-[10px]">
            <img src={buddy} alt="" width={28} height={28} className="size-[28px] shrink-0" />
            <p aria-live="polite" className="min-w-0 text-sm/[var(--leading-relaxed)] text-grey-950">{sampleReply(draft)}</p>
          </div>
          <p className="border-t border-solid border-rule pt-[12px] text-xs/[var(--leading-snug)] text-grey-500">A sample of your settings, not real data.</p>
        </aside>
      </div>

      {clearing && (
        <Dialog
          title="Forget everything?"
          subtitle="Buddy will lose all the details it has saved. Your chats stay."
          width={440}
          onClose={() => setClearing(false)}
          footer={
            <>
              <button type="button" onClick={() => setClearing(false)} className={buttonQuiet}>Cancel</button>
              <button
                type="button"
                onClick={() => {
                  setMemories([])
                  setClearing(false)
                  onToast('Buddy forgot everything')
                }}
                className={buttonDanger}
              >
                Forget everything
              </button>
            </>
          }
        />
      )}
    </div>
  )
}
