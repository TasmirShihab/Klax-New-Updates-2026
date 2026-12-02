import { useEffect, useRef, useState } from 'react'
import { useI18n } from '../../i18n'
import { BuddyPresence } from '../../components/buddy/BuddyPresence'
import { BuddyDialogue } from '../../components/buddy/BuddyDialogue'
import { useBuddyVoice } from '../../components/buddy/useBuddyVoice'
import { LanguagePicker } from '../../components/layout/LanguagePicker'
import { ROLES, type RoleId } from '../../lib/roles'
import { findTool, toolById, toolsForRole } from '../../lib/tools'
import type { Profile } from '../../lib/profile'
import logoKlax from '../../assets/img/logo-klax.svg'

type Stage = 'name' | 'role' | 'tools' | 'ready'

/**
 * Onboarding as a conversation with Buddy: Buddy speaks from a balloon, the
 * user answers below it, and Buddy answers back in the same place rather than
 * the screen changing around them.
 *
 * Three questions — a name, a team, and the tools the work already lives in.
 * The offered answers sit *above* the field, because on every step but the
 * first they are the expected way to answer and the field is the exception.
 *
 * The tools question is multi-select and its options depend on the team just
 * given, so someone in HR is not offered a sales pipeline. They are
 * self-reported context, not integrations: see `lib/tools.ts`.
 */
export function BuddyRoom({ onComplete }: { onComplete: (profile: Profile) => void }) {
  const { t } = useI18n()
  const voice = useBuddyVoice()
  const [stage, setStage] = useState<Stage>('name')
  const [name, setName] = useState('')
  const [role, setRole] = useState<RoleId | ''>('')
  const [tools, setTools] = useState<string[]>([])
  const [draft, setDraft] = useState('')
  const fieldRef = useRef<HTMLInputElement>(null)
  const opened = useRef(false)

  useEffect(() => {
    if (opened.current) return
    opened.current = true
    void voice.say(t('buddy.room.askName'))
  }, [voice, t])

  function submitName(value: string) {
    const trimmed = value.trim()
    if (!trimmed) return

    // Anything that is plainly not a name is asked again rather than stored.
    if (!/^[\p{L}][\p{L}\p{M}'’ -]{0,44}$/u.test(trimmed)) {
      setDraft('')
      void voice.say(t('buddy.room.needName'))
      return
    }

    setName(trimmed)
    setDraft('')
    setStage('role')
    void voice.say(t('buddy.room.gotName', { name: trimmed.split(/\s+/)[0] }))
  }

  /** One team, so a second pick replaces the first rather than adding to it. */
  function pickRole(next: RoleId) {
    setRole(next)
    setDraft('')
  }

  function leaveRole(label: string) {
    setStage('tools')
    setDraft('')
    void voice.say(`${t('buddy.room.gotRole', { role: label })} ${t('buddy.room.askTools')}`)
  }

  function pickTool(id: string) {
    setTools((current) => (current.includes(id) ? current : [...current, id]))
  }

  function dropTool(id: string) {
    setTools((current) => current.filter((tool) => tool !== id))
  }

  /**
   * Add whatever was typed. A name we recognise becomes that tool — canonical
   * spelling, its icon, and no duplicate if it is already in the field —
   * while anything else is kept exactly as written.
   */
  function addTyped(value: string) {
    const trimmed = value.trim()
    if (!trimmed) return

    const known = findTool(trimmed)
    const id = known?.id ?? trimmed

    setTools((current) => {
      const already = current.some(
        (tool) => tool === id || tool.toLowerCase() === id.toLowerCase(),
      )
      return already ? current : [...current, id]
    })
    setDraft('')
  }

  /** The last question is answered; Buddy sums up and offers the way in. */
  function leaveTools(chosen: string[]) {
    setStage('ready')
    setDraft('')

    const spoken = chosen
      .map((id) => toolById(id)?.label ?? id)
      .slice(0, 3)
      .join(', ')

    void voice.say(
      `${chosen.length ? t('buddy.room.gotTools', { tools: spoken }) : t('buddy.room.gotToolsNone')} ${t('buddy.room.handoff')}`,
    )
  }

  const catalogue = role ? toolsForRole(role) : []
  const placeholder =
    stage === 'name'
      ? t('buddy.room.namePlaceholder')
      : stage === 'tools'
        ? t('buddy.room.toolsOtherPlaceholder')
        : t('buddy.room.rolePlaceholder')

  return (
    <main className="buddy-room">
      {/* The room has no sidebar, so the two things that are always available
          sit in its corners: who this is, and what language it speaks. */}
      <header className="buddy-room__header">
        <img src={logoKlax} alt="Klax" width={70} height={32} className="h-[32px] w-[70px]" />
        <LanguagePicker variant="bare" />
      </header>

      <section className="buddy-room__column" aria-label={t('buddy.room.yourMessage')}>
        <BuddyDialogue line={voice.line} talking={voice.talking} />

        <BuddyPresence talking={voice.talking} energy={voice.energy} />


        {/* The offered answers, above the field they are an alternative to. */}
        {stage === 'role' ? (
          <div className="buddy-suggestions" role="group" aria-label={t('buddy.room.askName')}>
            {ROLES.filter((option) => option.id !== role).map((option) => (
              <button key={option.id} type="button" onClick={() => pickRole(option.id)}>
                {t(option.labelKey)}
              </button>
            ))}
          </div>
        ) : null}

        {stage === 'tools' ? (
          <>
            {/* Only what has not been picked yet. A chosen tool leaves this
                list and reappears as a token in the field, so the list is
                always "what else?" rather than a set of toggles to re-read. */}
            <div className="buddy-suggestions" role="group" aria-label={t('buddy.room.askTools')}>
              {catalogue
                .filter(({ id }) => !tools.includes(id))
                .map(({ id, label, Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => pickTool(id)}
                    className="buddy-suggestions__tool"
                  >
                    <Icon size={15} strokeWidth={1.6} aria-hidden />
                    {label}
                  </button>
                ))}

              <button
                type="button"
                onClick={() => fieldRef.current?.focus()}
                className="buddy-suggestions__tool"
              >
                {t('buddy.room.toolsOther')}
              </button>
            </div>

          </>
        ) : null}

        {stage === 'ready' ? null : (
        <form
          className="buddy-composer"
          /**
           * The arrow commits what is in the field, and moves on when there is
           * nothing left to commit — the same gesture every token field uses
           * for Enter. It is the only way forward, so no step needs its own
           * confirm button.
           */
          onSubmit={(event) => {
            event.preventDefault()
            const typed = draft.trim()

            if (stage === 'name') {
              submitName(draft)
              return
            }

            if (stage === 'role') {
              if (typed) {
                const match = ROLES.find(
                  (option) => t(option.labelKey).toLowerCase() === typed.toLowerCase(),
                )
                pickRole((match ?? ROLES[ROLES.length - 1]).id)
                return
              }
              const chosen = ROLES.find((option) => option.id === role)
              if (chosen) leaveRole(t(chosen.labelKey))
              return
            }

            if (stage === 'tools') {
              if (typed) addTyped(typed)
              else leaveTools(tools)
            }
          }}
        >
          <label className="sr-only" htmlFor="buddy-message">
            {t('buddy.room.yourMessage')}
          </label>

          <div className="buddy-composer__field">
            {/* What has been picked, in the field it was picked into. Each one
                carries its own remove control, so nothing has to be found in a
                list again to be undone. */}
            {stage === 'role' && role ? (
              <span className="buddy-token">
                {t(ROLES.find((option) => option.id === role)!.labelKey)}
                <button
                  type="button"
                  onClick={() => setRole('')}
                  aria-label={t('buddy.room.removeTool', {
                    tool: t(ROLES.find((option) => option.id === role)!.labelKey),
                  })}
                  className="buddy-token__remove"
                >
                  <svg viewBox="0 0 12 12" aria-hidden width="9" height="9">
                    <path
                      d="M2.5 2.5l7 7m0-7l-7 7"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                    />
                  </svg>
                </button>
              </span>
            ) : null}

            {stage === 'tools'
              ? tools.map((id) => {
                  const known = toolById(id)
                  const Icon = known?.Icon
                  const label = known?.label ?? id
                  return (
                    <span key={id} className="buddy-token">
                      {Icon ? <Icon size={13} strokeWidth={1.7} aria-hidden /> : null}
                      {label}
                      <button
                        type="button"
                        onClick={() => dropTool(id)}
                        aria-label={t('buddy.room.removeTool', { tool: label })}
                        title={t('buddy.room.removeTool', { tool: label })}
                        className="buddy-token__remove"
                      >
                        <svg viewBox="0 0 12 12" aria-hidden width="9" height="9">
                          <path
                            d="M2.5 2.5l7 7m0-7l-7 7"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.7"
                            strokeLinecap="round"
                          />
                        </svg>
                      </button>
                    </span>
                  )
                })
              : null}

            <input
              ref={fieldRef}
              id="buddy-message"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder={
                (stage === 'tools' && tools.length) || (stage === 'role' && role)
                  ? ''
                  : placeholder
              }
              autoComplete={stage === 'name' ? 'given-name' : 'off'}
              maxLength={500}
              /* Backspace on an empty field removes the last token, which is
                 what every token field in the world does. */
              onKeyDown={(event) => {
                if (event.key === ',' && stage === 'tools' && draft.trim()) {
                  event.preventDefault()
                  addTyped(draft)
                  return
                }
                if (event.key !== 'Backspace' || draft !== '') return
                if (stage === 'tools' && tools.length) dropTool(tools[tools.length - 1])
                else if (stage === 'role' && role) setRole('')
              }}
            />
          </div>
          <button
            type="submit"
            className="buddy-send"
            aria-label={t('buddy.room.send')}
            /* Enabled when there is something to commit or somewhere to go.
               The tools step may be left empty: "I use none of these" is a
               real answer, and Buddy has a line for it. */
            disabled={
              (stage === 'name' && draft.trim().length === 0) ||
              (stage === 'role' && draft.trim().length === 0 && !role)
            }
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              width="19"
              height="19"
            >
              <path d="M12 20V4m-6 6 6-6 6 6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </form>
        )}

        {/* The last screen asks for nothing, so it holds nothing to fill in:
            Buddy's summary, and one way in. */}
        {stage === 'ready' ? (
          <button
            type="button"
            onClick={() => onComplete({ name, role, tools })}
            className="buddy-start"
          >
            {t('buddy.room.start')}
          </button>
        ) : null}

        {/* The finished line, announced once — not every character. */}
        <p className="sr-only" role="status" aria-live="polite">
          {voice.talking ? '' : voice.line}
        </p>
      </section>
    </main>
  )
}
