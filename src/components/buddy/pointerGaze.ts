/**
 * One pointer listener for every face on screen.
 *
 * Buddy appears several times at once — the floating character, the agent rail,
 * the selector menu, the login lockup — and each of those faces wants the same
 * fact: where the pointer is. A listener per face would be the same event
 * handled N times a frame, so the window is read once here and the position is
 * handed out.
 *
 * The listener itself is only attached while something is watching, so a screen
 * with no Buddy on it pays nothing.
 */

export type PointerPosition = { x: number; y: number }

type Listener = (position: PointerPosition) => void

const listeners = new Set<Listener>()

/** Last known pointer position, so a face mounting mid-session starts aimed. */
let latest: PointerPosition | null = null

function onPointerMove(event: PointerEvent) {
  latest = { x: event.clientX, y: event.clientY }
  for (const listener of listeners) listener(latest)
}

export function subscribeToPointer(listener: Listener) {
  listeners.add(listener)
  if (listeners.size === 1) {
    window.addEventListener('pointermove', onPointerMove, { passive: true })
  }
  if (latest) listener(latest)

  return () => {
    listeners.delete(listener)
    if (listeners.size === 0) {
      window.removeEventListener('pointermove', onPointerMove)
      // Deliberately keep `latest`: the next face to mount should know where
      // the pointer already is rather than staring straight ahead until it moves.
    }
  }
}
