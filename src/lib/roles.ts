import type { MessageKey } from '../i18n'

/**
 * The teams onboarding can put someone on, derived from PRODUCT.md's confirmed
 * audience (non-technical business staff).
 *
 * The stored value is the stable `id`, never the translated label — a profile
 * saved in German must still resolve to the same team in English. This lives in
 * `lib` rather than beside a screen because the profile, Buddy's script and the
 * agent rail all need it, and none of them should import from a page.
 */
export type RoleId =
  | 'operations'
  | 'marketing'
  | 'sales'
  | 'hr'
  | 'finance'
  | 'support'
  | 'it'
  | 'exec'
  | 'other'

export const ROLES: { id: RoleId; labelKey: MessageKey }[] = [
  { id: 'operations', labelKey: 'onboarding.roles.operations' },
  { id: 'marketing', labelKey: 'onboarding.roles.marketing' },
  { id: 'sales', labelKey: 'onboarding.roles.sales' },
  { id: 'hr', labelKey: 'onboarding.roles.hr' },
  { id: 'finance', labelKey: 'onboarding.roles.finance' },
  { id: 'support', labelKey: 'onboarding.roles.support' },
  { id: 'it', labelKey: 'onboarding.roles.it' },
  { id: 'exec', labelKey: 'onboarding.roles.exec' },
  { id: 'other', labelKey: 'onboarding.roles.other' },
]
