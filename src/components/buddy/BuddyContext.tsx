import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import type { BuddyMood } from './BuddyFace'

/** One thing Buddy has to say, anchored somewhere in the UI. */
export type BuddyMessage = {
  id: string
  title: string
  body?: string
}

type BuddyState = {
  mood: BuddyMood
  messages: BuddyMessage[]
  activeIndex: number
  visible: boolean
}

type BuddyApi = BuddyState & {
  active: BuddyMessage | null
  say: (messages: BuddyMessage[]) => void
  setMood: (mood: BuddyMood) => void
  show: (index: number) => void
  dismiss: () => void
}

const BuddyContext = createContext<BuddyApi | null>(null)

/**
 * Buddy's presence outlives any single screen, so its state lives above the
 * router. Screens call `say()` to hand Buddy something to talk about; Buddy
 * itself decides how that appears.
 */
export function BuddyProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<BuddyState>({
    mood: 'idle',
    messages: [],
    activeIndex: 0,
    visible: true,
  })

  const say = useCallback((messages: BuddyMessage[]) => {
    setState((prev) => ({ ...prev, messages, activeIndex: 0, visible: true, mood: 'speaking' }))
  }, [])

  const setMood = useCallback((mood: BuddyMood) => {
    setState((prev) => ({ ...prev, mood }))
  }, [])

  const show = useCallback((index: number) => {
    setState((prev) => ({
      ...prev,
      activeIndex: Math.max(0, Math.min(index, prev.messages.length - 1)),
    }))
  }, [])

  const dismiss = useCallback(() => {
    setState((prev) => ({ ...prev, visible: false, mood: 'idle' }))
  }, [])

  const value = useMemo<BuddyApi>(
    () => ({
      ...state,
      active: state.messages[state.activeIndex] ?? null,
      say,
      setMood,
      show,
      dismiss,
    }),
    [state, say, setMood, show, dismiss],
  )

  return <BuddyContext.Provider value={value}>{children}</BuddyContext.Provider>
}

export function useBuddy() {
  const ctx = useContext(BuddyContext)
  if (!ctx) throw new Error('useBuddy must be used inside a BuddyProvider')
  return ctx
}
