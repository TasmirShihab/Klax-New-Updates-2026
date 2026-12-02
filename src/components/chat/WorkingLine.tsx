import { useEffect, useState } from 'react'

/** How long each working step stays before the next. */
const STEP_MS = 2400

/** What the agent is doing right now, one step after another, in the working shimmer. */
export function WorkingLine({ steps, from = 0 }: { steps: string[]; /** The step it starts on. */ from?: number }) {
  const [at, setAt] = useState(Math.max(from, 0))
  useEffect(() => {
    if (steps.length < 2) return
    const t = window.setInterval(() => setAt((n) => (n + 1) % steps.length), STEP_MS)
    return () => clearInterval(t)
  }, [steps])
  const step = steps[at % steps.length]
  return (
    <span key={step} className="step-in block truncate">
      <span className="text-working">{step}…</span>
    </span>
  )
}
