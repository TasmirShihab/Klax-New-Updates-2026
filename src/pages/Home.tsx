import { useEffect, useMemo, useRef, useState } from 'react'
import { LeftNav } from '../components/layout/LeftNav'
import { SkipLink } from '../components/layout/SkipLink'
import { AgentRail } from '../components/layout/AgentRail'
import { Greeting } from '../components/home/Greeting'
import { Composer } from '../components/home/Composer'
import { ChatLimitNotice } from '../components/settings/personal/ChatLimitNotice'
import { ScopeChip } from '../components/home/ScopeChip'
import { TopBarActions } from '../components/home/TopBarActions'
import { BuddyFloat, type BuddyPhase } from '../components/buddy'
import { CreateAgent } from './agent/CreateAgent'
import { emptyDraft, type AgentDraft } from '../lib/agentDraft'
import type { ComposerMode } from '../components/home/composerModes'
import { useI18n } from '../i18n'
import { buildBuddyScript } from '../lib/buddyScript'
import { BUDDY, type Agent } from '../lib/agents'
import { firstName, type Profile } from '../lib/profile'
import bgGlow from '../assets/img/bg-glow.svg'

/** The skip link's destination: the thing the user came to type into. */
const COMPOSER_ID = 'klax-composer'

/** Buddy's dive into the composer, and the box's single pulse afterwards. */
const DIVE_MS = 620
const GLOW_MS = 900

/**
 * Klax home / new-chat screen — Figma node 7740:43784.
 *
 * The greeting headline is text only — Buddy's face is not repeated above it,
 * since Buddy is already on screen as the floating character, and Buddy's own
 * opening line skips the greeting so it is not said twice.
 */
export function Home({ profile, outOfCredits = false }: { profile: Profile; outOfCredits?: boolean }) {
  const { t } = useI18n()
  const beats = useMemo(() => buildBuddyScript(profile, t), [profile, t])
  const [prompt, setPrompt] = useState('')
  const composerRef = useRef<HTMLDivElement>(null)
  const agentSlotRef = useRef<HTMLDivElement>(null)
  /** Buddy's home on this screen: just above the greeting. */
  const dockRef = useRef<HTMLDivElement>(null)
  const [agent, setAgent] = useState<Agent>(BUDDY)
  const [phase, setPhase] = useState<BuddyPhase>('roaming')
  const [mode, setMode] = useState<ComposerMode | null>(null)
  const [railExpanded, setRailExpanded] = useState(false)
  /**
   * True while the recipient list is open. Buddy floats over the work on its
   * own layer, and the menu — nested inside the content column — cannot rank
   * above a sibling of that column however high its own `z-index` goes. So the
   * character steps behind for as long as the list is up: a decorative layer
   * should never cover the thing the user is reading.
   */
  const [agentMenuOpen, setAgentMenuOpen] = useState(false)
  /** Open while the user is building an agent — see `pages/agent`. */
  const [building, setBuilding] = useState(false)
  const [draft, setDraft] = useState<AgentDraft>(emptyDraft)
  const [stepIndex, setStepIndex] = useState(0)

  /**
   * The first time the user clicks into the composer, Buddy dives into the box,
   * the box lights up once, and Buddy resurfaces at the corner to watch. It
   * happens once — after that Buddy just stays perched.
   *
   * Each leg schedules only its own successor. Scheduling the whole chain in
   * one effect does not work: the effect re-runs when the phase changes, and
   * its cleanup cancels the later timer it set itself, stranding Buddy inside
   * the box.
   */
  useEffect(() => {
    if (phase === 'diving') {
      const toInside = window.setTimeout(() => setPhase('inside'), DIVE_MS)
      return () => window.clearTimeout(toInside)
    }
    if (phase === 'inside') {
      // Buddy waits for the glow to finish before surfacing.
      const toAttached = window.setTimeout(() => setPhase('attached'), GLOW_MS)
      return () => window.clearTimeout(toAttached)
    }
  }, [phase])

  /**
   * Clicking into the box invites Buddy in — but only when the box is still
   * addressed to Buddy. With an agent in the recipient seat the prompt is
   * being written to that agent, and Buddy diving in on top of it would
   * contradict the chip and take a seat that is not free.
   */
  function onComposerFocus() {
    if (phase === 'roaming' && agent.kind === 'buddy') setPhase('diving')
  }

  /**
   * Detaching sends Buddy back out to hover and talk. With the chip gone, the
   * affordance is Buddy itself: clicking the perched face releases it, so
   * attaching stays a state the user controls rather than a one-way trip.
   */
  function detachBuddy() {
    setPhase('roaming')
  }

  /**
   * Choosing an agent releases Buddy from the box.
   *
   * The perch means "Buddy is the one reading this", so leaving it there while
   * the prompt is addressed to someone else says two contradictory things about
   * where the text is going. Buddy goes back to hovering — still on screen,
   * still available, no longer claiming the prompt. Picking Buddy again leaves
   * it hovering too; the next click into the box is what invites it back in.
   */
  function selectAgent(next: Agent) {
    setAgent(next)
    // Choosing Buddy explicitly seats it, without the dive: the user asked for
    // it by name, so the answer is Buddy already in the chip, not a journey.
    // Choosing anyone else empties the seat, including mid-dive — otherwise a
    // dive already in flight lands Buddy on a box addressed to someone else.
    if (next.kind === 'buddy') setPhase('attached')
    else if (phase !== 'roaming') setPhase('roaming')
  }

  /** Leave the builder, whichever layout it was in, and forget the draft. */
  function closeBuilder() {
    setBuilding(false)
    setDraft(emptyDraft())
    setStepIndex(0)
    setPrompt('')
  }

  if (building) {
    return (
      <CreateAgent
        draft={draft}
        onDraft={setDraft}
        index={stepIndex}
        onIndex={setStepIndex}
        onClose={closeBuilder}
        onCreated={closeBuilder}
      />
    )
  }

  return (
    /* Below the desktop floor the app scrolls rather than hiding content:
       `overflow-hidden` on a too-narrow window made the composer unreachable
       with no scrollbar to reveal it. Desktop is the designed scope; this is
       how it fails honestly outside it. */
    <div className="min-h-screen w-full overflow-x-auto bg-canvas">
      {/* Grid, not flex: the rail's width is a track, so opening it animates
          `grid-template-columns` instead of the rail's own `width` — animating
          a layout property on the element itself thrashes layout. */}
      <div
        className="app-shell grid h-screen min-h-[600px] w-full min-w-[1200px] bg-canvas"
        style={{ gridTemplateColumns: `248px ${railExpanded ? 336 : 60}px minmax(0, 1fr)` }}
      >
        <SkipLink targetId={COMPOSER_ID} />
      <LeftNav userName={profile.name} />

      {/* Between the app's navigation and the work: what is working for you. */}
      <AgentRail
        expanded={railExpanded}
        onToggle={() => setRailExpanded((open) => !open)}
        selectedAgentId={agent.id}
        onSelectAgent={selectAgent}
        onCreateAgent={() => setBuilding(true)}
      />

      <main className="relative flex flex-1 items-center justify-center overflow-hidden">
        {/* Decorative and above the fold: lazy-loading it would delay the
            first paint of the screen, so it decodes off the main thread
            instead. */}
        <img
          src={bgGlow}
          alt=""
          aria-hidden
          width={2520}
          height={1842}
          decoding="async"
          className="pointer-events-none absolute top-[calc(50%+82px)] left-[calc(50%-24px)] h-[1842px] w-[2520px] max-w-none -translate-x-1/2 -translate-y-1/2 select-none"
        />

        <TopBarActions />

        {/* Buddy's layer sits above this (z-20): the character crosses in
            front of the work rather than being clipped by it. The trade is
            that an attached Buddy overlaps the box corner instead of tucking
            behind it. */}
        <div className="relative z-10 flex -translate-x-[28px] -translate-y-[10px] flex-col items-center">
          {/* The greeting steps aside while a question is on screen: it opens a
              session, and one is already open. Buddy's dock goes with it, so
              the character is not left pointing at a heading that is gone. */}
          <div ref={dockRef}>
            <Greeting name={firstName(profile.name)} />
          </div>

          <div className="mt-[32px] flex flex-col items-center">
            {outOfCredits && <ChatLimitNotice />}
            <div ref={composerRef}>
              <Composer
                id={COMPOSER_ID}
                value={prompt}
                onChange={setPrompt}
                onFocus={onComposerFocus}
                awake={phase === 'inside'}
                agent={agent}
                onAgentChange={selectAgent}
                agentArriving={phase === 'attached'}
                buddySeated={phase === 'attached'}
                onAgentMenuOpenChange={setAgentMenuOpen}
                onCreateAgent={() => setBuilding(true)}
                agentSlotRef={agentSlotRef}
                mode={mode}
                onModeChange={setMode}
              />
            </div>

            {/* A standing condition of the session, so it sits under the
                prompt rather than inside the sentence being written. */}
            <div className="mt-[10px] flex w-full justify-start">
              <ScopeChip project={agent.project ?? 'Project 001'} />
            </div>
          </div>
        </div>

        {/* Buddy owns the space around the composer. */}
        <BuddyFloat
          beats={beats}
          phase={phase}
          targetRef={composerRef}
          slotRef={agentSlotRef}
          dockRef={dockRef}
          behind={agentMenuOpen}
          onDetach={detachBuddy}
          onAgentPick={(agentName) => {
            setMode(null)
            setPrompt(`A "${agentName}" agent that `)
          }}
        />
      </main>
      </div>
    </div>
  )
}
