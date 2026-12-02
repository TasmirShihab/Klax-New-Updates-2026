import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { en, type Catalogue } from './en'
import { de } from './de'
import flagUs from '../assets/icons/flag-us.svg'

export type LocaleCode = 'en' | 'de'

export type Locale = {
  code: LocaleCode
  /** Endonym — a language is listed in its own language. */
  label: string
  short: string
  flag: string | null
}

/**
 * The locales the product can actually serve. The picker is built from this
 * list, so it can never offer a language that does not exist.
 */
export const LOCALES: Locale[] = [
  { code: 'en', label: 'English', short: 'Eng', flag: flagUs },
  { code: 'de', label: 'Deutsch', short: 'Deu', flag: null },
]

const catalogues = { en, de } as const

const STORAGE_KEY = 'klax.locale'

/** Dotted path into the catalogue, e.g. `nav.newChat`. */
type Leaves<T, Prefix extends string = ''> = {
  [K in keyof T & string]: T[K] extends string
    ? `${Prefix}${K}`
    : Leaves<T[K], `${Prefix}${K}.`>
}[keyof T & string]

export type MessageKey = Leaves<Catalogue>

function lookup(source: unknown, path: string): string | undefined {
  const value = path
    .split('.')
    .reduce<unknown>((node, key) => (node as Record<string, unknown> | undefined)?.[key], source)
  return typeof value === 'string' ? value : undefined
}

type I18n = {
  locale: LocaleCode
  setLocale: (code: LocaleCode) => void
  /** Translate a key, interpolating `{name}`-style placeholders. */
  t: (key: MessageKey, vars?: Record<string, string | number>) => string
}

const I18nContext = createContext<I18n | null>(null)

function readStoredLocale(): LocaleCode {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    if (stored && LOCALES.some((locale) => locale.code === stored)) return stored as LocaleCode
  } catch {
    // Storage can be unavailable; the default locale is a fine answer.
  }
  return 'en'
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<LocaleCode>(readStoredLocale)

  const setLocale = useCallback((code: LocaleCode) => {
    setLocaleState(code)
    document.documentElement.lang = code
    try {
      window.localStorage.setItem(STORAGE_KEY, code)
    } catch {
      // A choice that cannot be remembered still applies to this session.
    }
  }, [])

  const t = useCallback<I18n['t']>(
    (key, vars) => {
      // Fall back to English rather than showing a key or an empty string.
      const template = lookup(catalogues[locale], key) ?? lookup(en, key) ?? key
      if (!vars) return template
      return Object.entries(vars).reduce(
        (text, [name, value]) => text.replaceAll(`{${name}}`, String(value)),
        template,
      )
    },
    [locale],
  )

  const value = useMemo(() => ({ locale, setLocale, t }), [locale, setLocale, t])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n() {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error('useI18n must be used inside an I18nProvider')
  return ctx
}
