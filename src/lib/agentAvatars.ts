import scout from '../assets/img/agents/scout.png'
import invoice from '../assets/img/agents/invoice-chaser.png'
import sales from '../assets/img/agents/sales-manager.png'

/**
 * Agent avatars. Three are the supplied illustrations; the rest are one family
 * drawn here: a flat shape in any of the avatar colours, with Buddy's upright
 * oval eyes so they read as Klax's own. Each resolves to an image source, so
 * everything that shows an agent keeps using a plain <img>.
 *
 * Every shape stays inside a 27-unit radius of the centre, because avatars are
 * shown cropped to a circle.
 */
export type AvatarLook = { shape: string; color: string }

export const ORIGINALS = [
  { id: 'scout', label: 'Robot', src: scout },
  { id: 'ninja', label: 'Ninja', src: invoice },
  { id: 'pilot', label: 'Pilot', src: sales },
]

/** Colour tokens in tokens.css (`--color-avatar-*`). */
export const AVATAR_COLORS = [
  { id: 'indigo', label: 'Indigo', swatch: 'bg-avatar-indigo' },
  { id: 'sky', label: 'Sky', swatch: 'bg-avatar-sky' },
  { id: 'teal', label: 'Teal', swatch: 'bg-avatar-teal' },
  { id: 'green', label: 'Green', swatch: 'bg-avatar-green' },
  { id: 'amber', label: 'Amber', swatch: 'bg-avatar-amber' },
  { id: 'coral', label: 'Coral', swatch: 'bg-avatar-coral' },
  { id: 'pink', label: 'Pink', swatch: 'bg-avatar-pink' },
  { id: 'plum', label: 'Plum', swatch: 'bg-avatar-plum' },
  { id: 'violet', label: 'Violet', swatch: 'bg-avatar-violet' },
  { id: 'ink', label: 'Ink', swatch: 'bg-avatar-ink' },
]

const ring = (n: number, r: number, size: number) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2
    return `<circle cx="${(32 + Math.cos(a) * r).toFixed(1)}" cy="${(32 + Math.sin(a) * r).toFixed(1)}" r="${size}"/>`
  }).join('')

const star = (() => {
  const p = Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2
    const r = i % 2 ? 14 : 23
    return `${(32 + Math.cos(a) * r).toFixed(1)},${(33 + Math.sin(a) * r).toFixed(1)}`
  })
  return `<polygon points="${p.join(' ')}" stroke="C" stroke-width="7" stroke-linejoin="round"/>`
})()

/** `body` is drawn in the colour (C where a stroke needs it); `light` on top in a soft white; `eyes` is the eye line. */
const SHAPES: { id: string; label: string; body: string; light?: string; eyes?: number }[] = [
  { id: 'orb', label: 'Orb', body: '<circle cx="32" cy="32" r="22"/>', light: '<path d="M17 27A16 16 0 0 1 28 15.500" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>' },
  { id: 'hex', label: 'Hexagon', body: '<polygon points="32,13 48,22.5 48,41.5 32,51 16,41.5 16,22.5" stroke="C" stroke-width="7" stroke-linejoin="round"/>', light: '<rect x="27" y="43" width="10" height="4" rx="2"/>' },
  { id: 'block', label: 'Block', body: '<rect x="13" y="18" width="38" height="33" rx="11"/><rect x="30" y="9" width="4" height="11" rx="2"/><circle cx="32" cy="9.500" r="4"/>', light: '<rect x="20" y="43" width="24" height="3.500" rx="1.750"/>', eyes: 32 },
  { id: 'drop', label: 'Drop', body: '<path d="M32 7c5 11 18 17 18 30a18 18 0 0 1-36 0C14 24 27 18 32 7Z"/>', light: '<path d="M21 42a12 12 0 0 0 6 6" fill="none" stroke="#fff" stroke-width="3.500" stroke-linecap="round"/>', eyes: 35 },
  { id: 'cloud', label: 'Cloud', body: '<circle cx="22" cy="37" r="12"/><circle cx="42" cy="37" r="12"/><circle cx="32" cy="27" r="14"/><rect x="20" y="34" width="24" height="15" rx="7"/>', eyes: 33 },
  { id: 'star', label: 'Star', body: star, eyes: 32 },
  { id: 'shield', label: 'Shield', body: '<path d="M32 9 50 15v16c0 12-8 19-18 23-10-4-18-11-18-23V15Z" stroke="C" stroke-width="3" stroke-linejoin="round"/>', light: '<path d="m27 42 4 4 7-7" fill="none" stroke="#fff" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/>', eyes: 28 },
  { id: 'flower', label: 'Flower', body: `${ring(7, 14.5, 10)}<circle cx="32" cy="32" r="14"/>`, light: '<circle cx="32" cy="32" r="13"/>' },
  { id: 'sprout', label: 'Sprout', body: '<circle cx="32" cy="38" r="17.500"/><path d="M32 22c0-9 6-13 14-13 0 9-6 13-14 13Z"/><path d="M32 22c0-6-4-9-11-9 0 6 4 9 11 9Z"/>', light: '<path d="M34 20c1-4 4-7 8-8" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>', eyes: 37 },
  { id: 'bulb', label: 'Bulb', body: '<path d="M32 8a18 18 0 0 1 11 32c-2 2-2 4-2 5H23c0-1 0-3-2-5A18 18 0 0 1 32 8Z"/><rect x="24" y="46" width="16" height="9" rx="4"/>', light: '<rect x="24" y="46" width="16" height="3.500"/>', eyes: 27 },
  { id: 'gear', label: 'Gear', body: `${ring(8, 19, 6)}<circle cx="32" cy="32" r="19"/>`, light: '<path d="M26 41a9 9 0 0 0 12 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>', eyes: 30 },
  { id: 'heart', label: 'Heart', body: '<path d="M32 53C18 43 11 35 11 26a11 11 0 0 1 21-5 11 11 0 0 1 21 5c0 9-7 17-21 27Z"/>', light: '<path d="M17 25a6 6 0 0 1 5-5" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>', eyes: 30 },
  { id: 'gem', label: 'Gem', body: '<polygon points="21,15 43,15 53,28 32,51 11,28" stroke="C" stroke-width="5" stroke-linejoin="round"/>', light: '<polygon points="21,14 43,14 48,21 16,21"/>', eyes: 31 },
  { id: 'bell', label: 'Bell', body: '<path d="M32 11c10 0 15 8 15 18v7l4 7H13l4-7v-7c0-10 5-18 15-18Z" stroke="C" stroke-width="3" stroke-linejoin="round"/><circle cx="32" cy="48" r="6"/><circle cx="32" cy="10" r="3.500"/>', light: '<rect x="17" y="38" width="30" height="3.500" rx="1.750"/>', eyes: 28 },
  { id: 'cup', label: 'Cup', body: '<path d="M14 23h34v16a12 12 0 0 1-12 12H26a12 12 0 0 1-12-12Z" stroke="C" stroke-width="3" stroke-linejoin="round"/><path d="M48 27h2a6.500 6.500 0 0 1 0 13h-3" fill="none" stroke="C" stroke-width="4.500"/><path d="M26 9c-2 3 2 4 0 8M37 9c-2 3 2 4 0 8" fill="none" stroke="C" stroke-width="3.500" stroke-linecap="round"/>', light: '<rect x="15" y="23" width="32" height="3.500" rx="1.750"/>', eyes: 36 },
  { id: 'mushroom', label: 'Mushroom', body: '<path d="M32 10c13 0 22 9 22 19 0 4-2 5-5 5H15c-3 0-5-1-5-5 0-10 9-19 22-19Z"/><rect x="19" y="31" width="26" height="22" rx="10"/>', light: '<circle cx="20" cy="24" r="3.500"/><circle cx="33" cy="18" r="3"/><circle cx="45" cy="25" r="3.500"/>', eyes: 42 },
  { id: 'rocket', label: 'Rocket', body: '<path d="M32 7c9 6 13 14 13 24v14H19V31c0-10 4-18 13-24Z"/><path d="M20 31l-8 8v11l8-5ZM44 31l8 8v11l-8-5Z" stroke="C" stroke-width="2" stroke-linejoin="round"/><rect x="26" y="43" width="12" height="11" rx="5"/>', light: '<rect x="19" y="40" width="26" height="3.500"/>', eyes: 29 },
]

export const AVATAR_SHAPES = SHAPES.map(({ id, label }) => ({ id, label }))

const cache = new Map<string, string>()

/** The image source for a look. Falls back to the first original if it is unknown. */
export function avatarSrc({ shape, color }: AvatarLook): string {
  const original = ORIGINALS.find((o) => o.id === shape)
  if (original) return original.src
  const s = SHAPES.find((x) => x.id === shape)
  if (!s) return ORIGINALS[0].src
  const key = `${shape}/${color}`
  const hit = cache.get(key)
  if (hit) return hit
  const ink = getComputedStyle(document.documentElement).getPropertyValue(`--color-avatar-${color}`).trim()
  const y = s.eyes ?? 32
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 64 64"><g fill="${ink}">${s.body.replaceAll('"C"', `"${ink}"`)}</g>${s.light ? `<g fill="#fff" opacity=".3">${s.light}</g>` : ''}<g fill="#fff"><ellipse cx="25.500" cy="${y}" rx="3.600" ry="5.200"/><ellipse cx="38.500" cy="${y}" rx="3.600" ry="5.200"/></g></svg>`
  const src = `data:image/svg+xml,${encodeURIComponent(svg)}`
  cache.set(key, src)
  return src
}
