/**
 * Buddy is in one place at a time: free on the home page, or on the sidebar's
 * work cards while they show. Each place says where it is, so whichever one
 * Buddy turns up in can be flown to from the other.
 */

const FLIGHT_MS = 760
const EASE = 'cubic-bezier(0.16, 1, 0.3, 1)'

let homeEl: HTMLElement | null = null
let left: { rect: DOMRect; at: number } | null = null

/** Where Buddy is on the home page, while that page is open. */
export const setHomeSpot = (el: HTMLElement | null) => void (homeEl = el)
export const homeSpot = () => homeEl?.getBoundingClientRect()

/** Buddy is leaving the cards, from here. */
export const leaveCard = (el: HTMLElement) => {
  const rect = el.getBoundingClientRect()
  if (rect.width) left = { rect, at: performance.now() }
}
/** Where Buddy was on the cards, if it has only just left. */
export const cardSpot = () => (left && performance.now() - left.at < 400 ? left.rect : undefined)

/** Flies Buddy in from where it was, in an arc, or pops it up when there is nowhere to come from. */
export function arrive(el: HTMLElement, from?: DOMRect): Promise<unknown> {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return Promise.resolve()
  el.getAnimations().forEach((a) => a.cancel())
  const to = el.getBoundingClientRect()
  if (!from?.width || !to.width)
    return el.animate([{ transform: 'translateY(18px) scale(0.5)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: EASE }).finished.catch(() => {})
  const dx = from.left + from.width / 2 - (to.left + to.width / 2)
  const dy = from.top + from.height / 2 - (to.top + to.height / 2)
  const s = from.width / to.width
  return el.animate(
    [
      { transform: `translate(${dx}px, ${dy}px) scale(${s})`, zIndex: 50 },
      { transform: `translate(${dx * 0.42}px, ${dy * 0.42 - 46}px) scale(${1 + (s - 1) * 0.42}) rotate(${dx > 0 ? -8 : 8}deg)`, offset: 0.45, zIndex: 50 },
      { transform: 'none', zIndex: 50 },
    ],
    { duration: FLIGHT_MS, easing: 'ease-in-out' },
  ).finished.catch(() => {})
}
