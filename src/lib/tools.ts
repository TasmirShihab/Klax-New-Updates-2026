import {
  CalendarDays,
  ClipboardList,
  CreditCard,
  Database,
  FileSpreadsheet,
  FileText,
  Headphones,
  LineChart,
  Mail,
  Megaphone,
  MessageSquare,
  Package,
  PenTool,
  Presentation,
  Receipt,
  Server,
  Ticket,
  Users,
  type LucideIcon,
} from 'lucide-react'
import type { RoleId } from './roles'

/**
 * The tools someone says they work in.
 *
 * This is **self-reported context**, not an integration list. Klax has no
 * connectors yet; naming a tool here tells Buddy where the work lives so it can
 * ask better questions, and nothing more. Do not let this list imply that Klax
 * can read or write any of these — that would be a claim the product cannot
 * make (see PRODUCT.md, "Evidence on Hand").
 *
 * Names are proper nouns and stay untranslated, which is why they are literals
 * rather than message keys. The icons are generic marks from the project's
 * existing icon set: real brand logos are third-party trademarks and would need
 * their own licensing review before shipping.
 */
export type Tool = {
  id: string
  label: string
  Icon: LucideIcon
}

const CATALOGUE = {
  gmail: { id: 'gmail', label: 'Gmail', Icon: Mail },
  outlook: { id: 'outlook', label: 'Outlook', Icon: Mail },
  gdocs: { id: 'gdocs', label: 'Google Docs', Icon: FileText },
  gsheets: { id: 'gsheets', label: 'Google Sheets', Icon: FileSpreadsheet },
  excel: { id: 'excel', label: 'Excel', Icon: FileSpreadsheet },
  word: { id: 'word', label: 'Word', Icon: FileText },
  slides: { id: 'slides', label: 'Slides', Icon: Presentation },
  slack: { id: 'slack', label: 'Slack', Icon: MessageSquare },
  teams: { id: 'teams', label: 'Teams', Icon: MessageSquare },
  calendar: { id: 'calendar', label: 'Calendar', Icon: CalendarDays },
  notion: { id: 'notion', label: 'Notion', Icon: ClipboardList },
  asana: { id: 'asana', label: 'Asana', Icon: ClipboardList },
  jira: { id: 'jira', label: 'Jira', Icon: Ticket },
  hubspot: { id: 'hubspot', label: 'HubSpot', Icon: Megaphone },
  salesforce: { id: 'salesforce', label: 'Salesforce', Icon: LineChart },
  pipedrive: { id: 'pipedrive', label: 'Pipedrive', Icon: LineChart },
  ga: { id: 'ga', label: 'Google Analytics', Icon: LineChart },
  canva: { id: 'canva', label: 'Canva', Icon: PenTool },
  figma: { id: 'figma', label: 'Figma', Icon: PenTool },
  quickbooks: { id: 'quickbooks', label: 'QuickBooks', Icon: Receipt },
  xero: { id: 'xero', label: 'Xero', Icon: Receipt },
  stripe: { id: 'stripe', label: 'Stripe', Icon: CreditCard },
  sap: { id: 'sap', label: 'SAP', Icon: Database },
  workday: { id: 'workday', label: 'Workday', Icon: Users },
  bamboo: { id: 'bamboo', label: 'BambooHR', Icon: Users },
  greenhouse: { id: 'greenhouse', label: 'Greenhouse', Icon: Users },
  zendesk: { id: 'zendesk', label: 'Zendesk', Icon: Headphones },
  intercom: { id: 'intercom', label: 'Intercom', Icon: Headphones },
  shopify: { id: 'shopify', label: 'Shopify', Icon: Package },
  aws: { id: 'aws', label: 'AWS', Icon: Server },
  github: { id: 'github', label: 'GitHub', Icon: Server },
} satisfies Record<string, Tool>

/**
 * What each team is offered. Ordered by how likely it is to be the first thing
 * someone names, because the first two chips are the ones that get read.
 */
const BY_ROLE: Record<RoleId, (keyof typeof CATALOGUE)[]> = {
  operations: ['gsheets', 'excel', 'slack', 'notion', 'asana', 'sap', 'gmail'],
  marketing: ['ga', 'hubspot', 'canva', 'gdocs', 'slack', 'figma', 'gsheets'],
  sales: ['salesforce', 'hubspot', 'pipedrive', 'gmail', 'slides', 'gsheets', 'slack'],
  hr: ['bamboo', 'workday', 'greenhouse', 'gdocs', 'outlook', 'calendar', 'gsheets'],
  finance: ['excel', 'quickbooks', 'xero', 'stripe', 'sap', 'gsheets', 'outlook'],
  support: ['zendesk', 'intercom', 'slack', 'gmail', 'notion', 'gsheets'],
  it: ['jira', 'github', 'aws', 'slack', 'teams', 'notion', 'gsheets'],
  exec: ['slides', 'gsheets', 'gmail', 'slack', 'calendar', 'ga', 'salesforce'],
  other: ['gmail', 'gdocs', 'gsheets', 'excel', 'slack', 'calendar', 'notion'],
}

/** The tools to offer someone on this team. */
export function toolsForRole(role: RoleId | ''): Tool[] {
  const ids = BY_ROLE[role || 'other']
  return ids.map((id) => CATALOGUE[id])
}

const ALL: Tool[] = Object.values(CATALOGUE)

/**
 * A tool by id, from anywhere in the catalogue.
 *
 * A token can hold a tool the current team was never offered — someone in
 * Finance who types "gmail" — so tokens resolve against the whole catalogue,
 * not against the shortlist on screen. Without this such a tool renders as
 * bare text with no icon.
 */
export function toolById(id: string): Tool | undefined {
  return ALL.find((tool) => tool.id === id)
}

/**
 * What the user typed, matched to a known tool.
 *
 * Matches on the name, ignoring case, spaces and punctuation, so "google
 * docs", "GoogleDocs" and "Google Docs" all land on the same entry rather than
 * becoming three different answers. Returns undefined when it is genuinely
 * something we do not know, which is a legitimate answer and gets kept
 * verbatim.
 */
export function findTool(query: string): Tool | undefined {
  const normalise = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, '')
  const needle = normalise(query)
  if (!needle) return undefined
  return ALL.find((tool) => normalise(tool.label) === needle || tool.id === needle)
}
