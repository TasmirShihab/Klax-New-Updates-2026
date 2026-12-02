import sharepoint from '../assets/img/brands/sharepoint.png'
import github from '../assets/img/brands/github.png'
import gmail from '../assets/img/brands/gmail.png'
import outlook from '../assets/img/brands/outlook.png'
import hubspot from '../assets/img/brands/hubspot.png'
import type { AvatarLook } from './agentAvatars'

/** "Agents for you" on the home page (Figma 8988:198603): ready-made agents by Klax. */
export type AgentTemplate = { id: string; name: string; about: string; by: string; apps: { name: string; src: string }[]; look: AvatarLook }

const app = { sharepoint: { name: 'SharePoint', src: sharepoint }, github: { name: 'GitHub', src: github }, gmail: { name: 'Gmail', src: gmail }, outlook: { name: 'Outlook', src: outlook }, hubspot: { name: 'HubSpot', src: hubspot } }

export const AGENT_TEMPLATES: AgentTemplate[] = [
  { id: 'knowledge-hub', name: 'Knowledge Hub', about: 'Helps with learning materials and explains how things work', by: 'Klax', apps: [app.sharepoint, app.github, app.gmail], look: { shape: 'bulb', color: 'indigo' } },
  { id: 'automation', name: 'Automation', about: 'Takes over the steps you repeat between your apps', by: 'Klax', apps: [app.outlook, app.github, app.hubspot], look: { shape: 'gear', color: 'teal' } },
  { id: 'performance', name: 'Performance', about: 'Tracks your results and points out what has changed', by: 'Klax', apps: [app.hubspot, app.github, app.gmail], look: { shape: 'rocket', color: 'pink' } },
]
