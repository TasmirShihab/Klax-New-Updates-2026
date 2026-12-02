import { useI18n } from '../../i18n'

type BuddyDialogueProps = {
  line: string
  talking: boolean
  /** Controls that belong to what Buddy just said: an offer, dots, a way out. */
  children?: React.ReactNode
  /** `compact` narrows the balloon for use beside the app's own content. */
  size?: 'full' | 'compact'
  /**
   * Which edge the tail sits on, which is the side Buddy is on. `down` is the
   * onboarding stack, where Buddy is beneath; `left`/`right` are for the app,
   * where Buddy stands next to what it is saying.
   */
  tail?: 'down' | 'left' | 'right'
}

/**
 * What Buddy is saying, in a balloon that points down at Buddy.
 *
 * The tail is a rotated square inheriting the balloon's own background, so the
 * two never disagree about colour. Which edge it sits on says where Buddy is:
 * beneath the balloon in onboarding, beside it in the app. The three-bar meter beside the name only
 * moves while Buddy is mid-sentence — it is the one thing on screen that says
 * "still going" without a spinner.
 *
 * The typed text is not announced as it arrives: a live region firing on every
 * character is unusable. The finished line is announced once instead, from the
 * page.
 */
export function BuddyDialogue({
  line,
  talking,
  children,
  size = 'full',
  tail = 'down',
}: BuddyDialogueProps) {
  const { t } = useI18n()

  return (
    <div
      className={`buddy-balloon buddy-balloon--${size} buddy-balloon--tail-${tail} relative rounded-[24px] border border-solid border-[var(--color-balloon-edge)] bg-[var(--color-balloon)] ${
        talking ? 'is-speaking' : ''
      }`}
    >
      <p className="buddy-balloon__eyebrow">
        {t('agents.buddy.name')}
        <span aria-hidden className="buddy-meter">
          <i />
          <i />
          <i />
        </span>
      </p>

      <p className="buddy-balloon__line">
        {line}
        {talking ? <span aria-hidden className="buddy-caret" /> : null}
      </p>

      {children}
    </div>
  )
}
