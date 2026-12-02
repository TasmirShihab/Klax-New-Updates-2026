import { ChartColumn, FolderSearch, Globe, Image, Mail, Plug, type LucideIcon } from 'lucide-react'

/** Something an agent can do in a chat, beyond writing back. */
export type AgentAction = { id: string; name: string; about: string; Icon: LucideIcon }

export const ACTION_LIBRARY: AgentAction[] = [
  { id: 'web', name: 'Web search', about: 'Searches the web to improve response quality, especially for factual or news', Icon: Globe },
  { id: 'image', name: 'Image generation', about: 'Generates images in the chat using natural language', Icon: Image },
  { id: 'folders', name: 'Folders', about: 'Looks through the folders you give it', Icon: FolderSearch },
  { id: 'analysis', name: 'Data analysis', about: 'Reads spreadsheets and turns them into charts', Icon: ChartColumn },
  { id: 'email', name: 'Email', about: 'Drafts and sends email, once you approve it', Icon: Mail },
  { id: 'tools', name: 'External tools', about: 'Uses the apps connected to your workspace', Icon: Plug },
]

/** What an agent starts with. */
export const DEFAULT_ACTIONS = ['web', 'image']
