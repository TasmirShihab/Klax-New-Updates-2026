/**
 * The signed-in admin's own account: sample data until there is a backend.
 *
 * Connected apps live in `lib/integrations.ts`; here is only each person's choice
 * about how Buddy and agents may use them.
 */
import { BookOpen, Globe, Image, PenLine, type LucideIcon } from 'lucide-react'

export const accountInfo = {
  name: 'James Carter',
  email: 'james.carter@selisegroup.com',
  jobTitle: 'Operations lead',
  language: 'English',
  timeZone: 'Zürich (GMT+1)',
  role: 'Admin',
  memberSince: 'Jan 12, 2026',
  passwordChanged: 'Aug 12, 2026',
}

export const LANGUAGES = ['English', 'Deutsch']
export const TIME_ZONES = ['Zürich (GMT+1)', 'London (GMT)', 'Dhaka (GMT+6)', 'New York (GMT-5)']

export type Session = { id: string; device: string; place: string; when: string; current?: boolean }

export const initialSessions: Session[] = [
  { id: 's1', device: 'Chrome on Mac', place: 'Zürich, Switzerland', when: 'Active now', current: true },
  { id: 's2', device: 'Safari on iPhone', place: 'Zürich, Switzerland', when: '2 hours ago' },
  { id: 's3', device: 'Chrome on Windows', place: 'Dhaka, Bangladesh', when: 'Oct 28, 2026' },
]

export const SETUP_KEY = 'KLAX SAMP LE2F ACOD'
export const RECOVERY_CODES = ['4F7K-92QD', 'H3MX-7T2P', '9ZLC-5R8W', 'B6NV-1Y4G', 'T8JS-3E6A', 'Q2UP-8K9M']

export type Tone = 'friendly' | 'professional' | 'direct'
export type Length = 'short' | 'balanced' | 'detailed'

export const TONES: { id: Tone; label: string }[] = [
  { id: 'friendly', label: 'Friendly' },
  { id: 'professional', label: 'Professional' },
  { id: 'direct', label: 'Direct' },
]

export const LENGTHS: { id: Length; label: string }[] = [
  { id: 'short', label: 'Short' },
  { id: 'balanced', label: 'Balanced' },
  { id: 'detailed', label: 'Detailed' },
]

export const REPLY_LANGUAGES = ['Same as my message', 'English', 'Deutsch']

export type Personal = { callMe: string; tone: Tone; length: Length; replyLanguage: string; about: string; instructions: string }

export const initialPersonal: Personal = {
  callMe: 'James',
  tone: 'friendly',
  length: 'balanced',
  replyLanguage: 'Same as my message',
  about: 'I run operations at SELISE and look after our Klax team.',
  instructions: '',
}

export const initialMemories = [
  { id: 'm1', text: 'Prefers weekly reports as bullet points' },
  { id: 'm2', text: 'Works with the Zürich and Dhaka teams' },
  { id: 'm3', text: 'Reviews team usage on Mondays' },
]

/** What the preview says, so tone and length are felt rather than described. */
export function sampleReply(p: Pick<Personal, 'callMe' | 'tone' | 'length'>) {
  const name = p.callMe.trim()
  const opening = {
    friendly: `Hi${name ? ` ${name}` : ''}! Here's how last week went.`,
    professional: `${name ? `${name}, here` : 'Here'} is last week's summary.`,
    direct: 'Last week:',
  }[p.tone]
  const body = {
    short: 'We had 12 sales calls and 3 new deals.',
    balanced: 'We had 12 sales calls and 3 new deals. Most questions were about pricing.',
    detailed: 'We had 12 sales calls and 3 new deals. Most questions were about pricing, so a clearer price sheet would help. Two deals could close this week.',
  }[p.length]
  return `${opening} ${body}`
}

export type Permission = 'allow' | 'changes' | 'ask' | 'off'

export const PERMISSIONS: Record<Permission, { label: string; hint: string }> = {
  allow: { label: 'Always allow', hint: 'Use it without asking' },
  changes: { label: 'Ask before changes', hint: 'Read freely, ask before sending or changing anything' },
  ask: { label: 'Ask every time', hint: 'Check with me before each use' },
  off: { label: 'Off', hint: "Don't use this tool" },
}

export type Tool = {
  id: string
  name: string
  does: string
  Icon: LucideIcon
  /** Can it send or change something? If not, "Ask before changes" means nothing here. */
  changes: boolean
  permission: Permission
}

/** Each person's starting choice for the apps connected in the sample data. */
export const initialAppPermissions: Record<string, Permission> = { sharepoint: 'changes', hubspot: 'changes', github: 'ask' }

export const initialTools: Tool[] = [
  { id: 'web', name: 'Web search', does: 'Look things up online', Icon: Globe, changes: false, permission: 'allow' },
  { id: 'knowledge', name: 'Knowledge Base', does: 'Read your uploaded documents', Icon: BookOpen, changes: false, permission: 'allow' },
  { id: 'images', name: 'Create images', does: 'Generate pictures from a description', Icon: Image, changes: false, permission: 'allow' },
  { id: 'write', name: 'Write and edit', does: 'Draft and change documents in Klax', Icon: PenLine, changes: true, permission: 'allow' },
]
