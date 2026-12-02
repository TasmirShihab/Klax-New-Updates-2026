import { useId, useState } from 'react'
import { useI18n } from '../i18n'
import { LanguagePicker } from '../components/layout/LanguagePicker'
import { BuddyFace } from '../components/buddy'
import heroPhoto from '../assets/img/login-hero.jpg'
import logoKlaxLight from '../assets/img/logo-klax-light.svg'
import doodleEasy from '../assets/img/doodle-easy.svg'
import iconGoogle from '../assets/icons/brand-google.svg'

/**
 * The marketing panel's carousel. Only the first slide is written; the rest are
 * the design's empty dots, kept as real slides so adding copy is a data change
 * rather than a layout one.
 */
const HERO_SLIDES = 4

type LoginProps = {
  /** Hands off to onboarding. No auth backend exists yet — see the note below. */
  onAuthenticated: () => void
}

/**
 * Klax login — Figma node 3495:79319.
 *
 * Two panels: the photo sells the product, the form gets you past it. The photo
 * is the wider read but the form owns the keyboard, so the form panel is the
 * one that scrolls and the photo is a fixed, cropped backdrop.
 *
 * **There is no authentication here yet.** Every path — Google, the credential
 * form, sign-up — resolves locally and continues to onboarding, because no auth
 * service exists to call. The fields are still validated and the password still
 * uses a real password input, so wiring a provider later is a change of handler
 * rather than a change of markup. Nothing is transmitted or stored.
 */
export function Login({ onAuthenticated }: LoginProps) {
  const { t } = useI18n()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [touched, setTouched] = useState(false)
  const [slide, setSlide] = useState(0)
  const emailId = useId()
  const passwordId = useId()

  const emailMissing = touched && email.trim().length === 0
  const passwordMissing = touched && password.length === 0

  function submit(event: React.FormEvent) {
    event.preventDefault()
    setTouched(true)
    if (email.trim().length === 0 || password.length === 0) return
    onAuthenticated()
  }

  const fieldClass =
    'w-full rounded-[var(--radius-field)] border border-solid bg-surface px-[16px] py-[11px] text-sm/[var(--leading-relaxed)] text-grey-950 transition-shadow placeholder:text-grey-300 focus:shadow-[var(--shadow-lifted)] focus:outline-none'

  return (
    <div className="min-h-screen bg-grey-100 p-[16px]">
      <div className="grid min-h-[calc(100vh-32px)] gap-[16px] lg:grid-cols-2">
        {/* --- The pitch ---------------------------------------------------- */}
        {/* Below the two-column breakpoint the photo panel is dropped rather
            than stacked: it is atmosphere, and on a short screen it would push
            the form — the only thing on this page with a job — below the fold. */}
        <section className="relative hidden overflow-clip rounded-[var(--radius-composer)] lg:block">
          <img
            src={heroPhoto}
            alt=""
            aria-hidden
            className="absolute inset-0 size-full select-none object-cover object-top"
          />
          {/* Dark from the foot upward, so the headline sits on ink and the
              face at the top stays lit. */}
          <div
            aria-hidden
            className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent"
          />

          <div className="relative flex h-full flex-col justify-between p-[40px]">
            {/* Two things about this export. `self-start`: as a flex item in a
                column the image would otherwise stretch to the panel's full
                width, and the SVG had no aspect lock to resist it. And the
                355x220 box is mostly transparent glow — the wordmark itself is
                roughly half of it — so the height here is about double the mark
                you actually see, and the negative margins pull that dead margin
                back off the panel's padding. */}
            <img
              src={logoKlaxLight}
              alt="Klax — Business AI. Simplified."
              width={355}
              height={220}
              className="-mt-[26px] -ml-[30px] h-[150px] w-auto self-start select-none"
            />

            <div>
              <img src={doodleEasy} alt="" aria-hidden className="size-[76px] select-none" />

              <h2 className="mt-[20px] max-w-[460px] text-[length:var(--text-hero)]/[var(--leading-display)] font-semibold text-white">
                {t('login.heroHeadline')}
              </h2>
              <p className="mt-[12px] max-w-[380px] text-[length:var(--text-base)]/[var(--leading-relaxed)] text-grey-200">
                {t('login.heroBody')}
              </p>

              <div
                className="mt-[28px] flex items-center gap-[8px]"
                role="group"
                aria-label={t('login.heroProgress', { index: slide + 1, total: HERO_SLIDES })}
              >
                {Array.from({ length: HERO_SLIDES }, (_, index) => {
                  const current = index === slide
                  return (
                    <button
                      key={index}
                      type="button"
                      onClick={() => setSlide(index)}
                      aria-current={current || undefined}
                      aria-label={t('login.heroGoTo', { index: index + 1, total: HERO_SLIDES })}
                      /* 8px of paint, 28px of reach: the bar stays a bar and
                         the target still clears the pointer minimum. */
                      className="group flex h-[28px] cursor-pointer items-center"
                    >
                      <span
                        className={`h-[8px] rounded-[var(--radius-pill)] transition-all duration-300 ${
                          current
                            ? 'w-[36px] bg-white'
                            : 'w-[16px] bg-brand-50/30 group-hover:bg-brand-50/60'
                        }`}
                      />
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </section>

        {/* --- The form ----------------------------------------------------- */}
        <section className="relative flex flex-col rounded-[var(--radius-composer)] bg-surface px-[24px] py-[24px]">
          <div className="flex justify-end">
            <div className="w-[180px]">
              <LanguagePicker />
            </div>
          </div>

          <div className="flex flex-1 items-center justify-center py-[24px]">
            <div className="flex w-full max-w-[400px] flex-col gap-[24px]">
              <div className="flex items-center justify-center gap-[10px]">
                <BuddyFace mood="idle" size="md" />
                <h1 className="text-[length:var(--text-display)]/[var(--leading-display)] font-[family-name:var(--font-display)] text-black">
                  {t('login.welcome')}
                </h1>
              </div>

              <div className="flex flex-col gap-[20px]">
                <button
                  type="button"
                  onClick={onAuthenticated}
                  className="flex h-[46px] w-full cursor-pointer items-center justify-center gap-[10px] rounded-[var(--radius-pill)] border border-solid border-grey-200 px-[32px] text-sm/[var(--leading-tight)] font-medium text-black transition-colors duration-300 hover:border-grey-950 hover:bg-grey-50"
                >
                  <img src={iconGoogle} alt="" aria-hidden className="size-[18px]" />
                  {t('login.google')}
                </button>

                {/* The rule is drawn by the flanking borders, so the word sits
                    in a gap rather than on top of a line. */}
                <div className="flex items-center gap-[16px]">
                  <span aria-hidden className="h-px flex-1 bg-rule" />
                  <span className="text-sm/[var(--leading-tight)] font-medium text-black">
                    {t('login.or')}
                  </span>
                  <span aria-hidden className="h-px flex-1 bg-rule" />
                </div>

                <form onSubmit={submit} noValidate className="flex flex-col gap-[28px]">
                  <div className="flex flex-col gap-[18px]">
                    <div className="flex flex-col gap-[8px]">
                      <label
                        htmlFor={emailId}
                        className="text-sm/[var(--leading-tight)] font-medium text-black"
                      >
                        {t('login.email')}
                      </label>
                      <input
                        id={emailId}
                        type="email"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        onBlur={() => setTouched(true)}
                        autoComplete="email"
                        placeholder={t('login.emailPlaceholder')}
                        aria-invalid={emailMissing || undefined}
                        aria-describedby={emailMissing ? `${emailId}-error` : undefined}
                        className={`${fieldClass} ${emailMissing ? 'border-grey-900' : 'border-grey-200'}`}
                      />
                      {emailMissing ? (
                        <p id={`${emailId}-error`} className="text-sm text-grey-900">
                          {t('login.emailRequired')}
                        </p>
                      ) : null}
                    </div>

                    <div className="flex flex-col items-end gap-[10px]">
                      <div className="flex w-full flex-col gap-[8px]">
                        <label
                          htmlFor={passwordId}
                          className="text-sm/[var(--leading-tight)] font-medium text-black"
                        >
                          {t('login.password')}
                        </label>
                        <input
                          id={passwordId}
                          type="password"
                          value={password}
                          onChange={(event) => setPassword(event.target.value)}
                          onBlur={() => setTouched(true)}
                          autoComplete="current-password"
                          placeholder={t('login.passwordPlaceholder')}
                          aria-invalid={passwordMissing || undefined}
                          aria-describedby={passwordMissing ? `${passwordId}-error` : undefined}
                          className={`${fieldClass} ${
                            passwordMissing ? 'border-grey-900' : 'border-grey-200'
                          }`}
                        />
                        {passwordMissing ? (
                          <p id={`${passwordId}-error`} className="text-sm text-grey-900">
                            {t('login.passwordRequired')}
                          </p>
                        ) : null}
                      </div>

                      <button
                        type="button"
                        className="min-h-[28px] cursor-pointer rounded-[var(--radius-control)] text-sm/[var(--leading-relaxed)] font-medium text-black transition-colors hover:text-grey-500"
                      >
                        {t('login.forgot')}
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-col items-center gap-[18px]">
                    <button
                      type="submit"
                      className="flex h-[46px] w-full cursor-pointer items-center justify-center rounded-[var(--radius-pill)] bg-grey-950 px-[24px] text-sm/[var(--leading-tight)] font-semibold text-white transition-colors duration-300 hover:bg-grey-800"
                    >
                      {t('login.submit')}
                    </button>

                    <p className="text-sm/[var(--leading-relaxed)] text-grey-500">
                      {t('login.noAccount')}{' '}
                      <button
                        type="button"
                        onClick={onAuthenticated}
                        className="cursor-pointer font-semibold text-black underline decoration-transparent underline-offset-4 transition-colors hover:decoration-black"
                      >
                        {t('login.signUp')}
                      </button>
                    </p>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
