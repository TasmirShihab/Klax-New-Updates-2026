/**
 * The apps a workspace can connect. Sample data: `lib/tools.ts` records that Klax
 * has no connectors yet, so this shows the intended design and promises nothing.
 * Icons stay generic until real brand logos have had their licensing review.
 */
import { CalendarDays, Code2, FileText, FolderOpen, LineChart, Mail, Megaphone, MessageSquare, ClipboardList, Ticket, type LucideIcon } from 'lucide-react'

export type Access = 'read' | 'write'
export type Who = 'everyone' | 'some'

export type Integration = {
  id: string
  name: string
  does: string
  Icon: LucideIcon
  category: string
  /** Plain words for what each level of access allows. */
  reads: string
  changes: string
  status: 'available' | 'connected' | 'attention'
  access: Access
  who: Who
  people: string[]
  account?: string
  connectedOn?: string
  connectedBy?: string
  /** Agents that rely on it, so disconnecting can say what breaks. */
  agents: string[]
}

const app = (id: string, name: string, does: string, Icon: LucideIcon, category: string, reads: string, changes: string): Integration => ({
  id,
  name,
  does,
  Icon,
  category,
  reads,
  changes,
  status: 'available',
  access: 'read',
  who: 'everyone',
  people: [],
  agents: [],
})

export const initialIntegrations: Integration[] = [
  {
    ...app('sharepoint', 'SharePoint', 'Find, read and update company files', FolderOpen, 'Files', 'Find and read files', 'Create and update files'),
    status: 'connected',
    access: 'write',
    account: 'selise.sharepoint.com',
    connectedBy: 'James Carter',
    connectedOn: 'Mar 3, 2026',
    agents: ['SharePoint Demo', 'Report Support'],
  },
  {
    ...app('hubspot', 'HubSpot', 'Work with contacts, companies and deals', Megaphone, 'Sales', 'See contacts, companies and deals', 'Update records and log activity'),
    status: 'connected',
    access: 'write',
    who: 'some',
    people: ['a2', 's2', 's4'],
    account: 'SELISE Sales',
    connectedBy: 'James Carter',
    connectedOn: 'May 19, 2026',
    agents: ['HubSpot Demo', 'Proposal Writer'],
  },
  {
    ...app('github', 'GitHub', 'Read code and follow pull requests and issues', Code2, 'Projects', 'Read code, issues and pull requests', 'Open issues and comment'),
    status: 'attention',
    access: 'read',
    account: 'selise-org',
    connectedBy: 'Alvi Ehsan',
    connectedOn: 'Feb 11, 2026',
    agents: ['GitHub Assistant', 'Blocks Agent'],
  },
  app('drive', 'Google Drive', 'Find and read documents, sheets and slides', FileText, 'Files', 'Find and read files', 'Create and update files'),
  app('gmail', 'Gmail', 'Search, read and send email', Mail, 'Email and calendar', 'Search and read email', 'Draft and send email'),
  app('outlook', 'Outlook', 'Search, read and send email', Mail, 'Email and calendar', 'Search and read email', 'Draft and send email'),
  app('calendar', 'Calendar', 'See availability and schedule meetings', CalendarDays, 'Email and calendar', 'See events and availability', 'Create and change events'),
  app('slack', 'Slack', 'Search channels and post messages', MessageSquare, 'Chat', 'Search and read channels', 'Post messages'),
  app('teams', 'Microsoft Teams', 'Search chats and post messages', MessageSquare, 'Chat', 'Search and read chats', 'Post messages'),
  app('salesforce', 'Salesforce', 'Work with leads, accounts and opportunities', LineChart, 'Sales', 'See leads, accounts and opportunities', 'Update records and log activity'),
  app('notion', 'Notion', 'Search and update pages and databases', ClipboardList, 'Projects', 'Search and read pages', 'Create and update pages'),
  app('jira', 'Jira', 'Track and update issues', Ticket, 'Projects', 'See projects and issues', 'Create and update issues'),
]

export const CATEGORIES = ['Files', 'Email and calendar', 'Chat', 'Sales', 'Projects']

export const isConnected = (i: Integration) => i.status !== 'available'

export const canUse = (i: Integration, personId: string) => isConnected(i) && (i.who === 'everyone' || i.people.includes(personId))
