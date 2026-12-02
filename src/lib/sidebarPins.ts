/**
 * The places kept in the sidebar, between Search and More. Chosen in the Edit
 * sidebar window and remembered on this device.
 */

/** The most that fit without pushing the agents down. */
export const MAX_PINS = 2

const KEY = 'klax.sidebar'

export function loadPins(): string[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(parsed) ? parsed.filter((p): p is string => typeof p === 'string').slice(0, MAX_PINS) : []
  } catch {
    return []
  }
}

export function savePins(pins: string[]) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(pins))
  } catch {
    // Storage can be unavailable; the choice then lasts for this visit only.
  }
}

/** What the sidebar lists under Buddy. */
export type SidebarView = 'agents' | 'projects'

const VIEW_KEY = 'klax.sidebar-view'

export function loadView(): SidebarView {
  try {
    return window.localStorage.getItem(VIEW_KEY) === 'projects' ? 'projects' : 'agents'
  } catch {
    return 'agents'
  }
}

export function saveView(view: SidebarView) {
  try {
    window.localStorage.setItem(VIEW_KEY, view)
  } catch {
    // As above: it then lasts for this visit only.
  }
}
