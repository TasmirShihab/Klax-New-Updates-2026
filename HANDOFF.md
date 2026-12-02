# Klax — handoff

Everything another tool needs to understand what this app is, how a user moves
through it, and how far the build has actually got. Written 2026-09-10, at
commit `15a19d4` on `feat/login-onboarding-buddy-seat`.

Read in this order: **PRODUCT.md** (what the product is and who it is for) →
this file (flows and current state) → **DESIGN.md** (how it is allowed to look)
→ **CLAUDE.md** (repo conventions).

## Stack

React 19 · TypeScript · Vite 8 (rolldown) · Tailwind CSS v4 via
`@tailwindcss/vite`. No router, no state library, no backend. Screens are
chosen by `useState` in `src/App.tsx`; everything else is props.

```bash
npm install && npm run dev    # http://localhost:5173
npm run build                 # typecheck + production build
```

## The one idea

**Buddy is a superagent, not a widget.** The user can talk to Buddy, *or* pick
an agent and give it the task. The composer therefore always names its
recipient — the chip at its left says who is being addressed. Anything that
adds a *mode* to the box (a toggle between "chat" and "agent") contradicts the
model and is wrong.

Buddy is a character: it floats above the interface, drifts, blinks, follows
the pointer with its eyes, types its lines a grapheme at a time, can be dragged
anywhere, dives into the composer on first focus and perches on it afterwards.

## Screen map

```
App (src/App.tsx)
├── !authenticated ──────────► Login            src/pages/Login.tsx
├── authenticated, no profile ► Onboarding      src/pages/onboarding/BuddyRoom.tsx
└── authenticated + profile ──► Home            src/pages/Home.tsx
                                └── building ──► CreateAgent  src/pages/agent/CreateAgent.tsx
```

Two gates, both session state. `authenticated` has no auth service behind it —
a reload always returns to Login. `profile` is held in memory only while
onboarding is being designed, so a reload replays it; `PERSIST_PROFILE` in
`App.tsx` flips that back to real first-run behaviour.

## Journey 1 — Login

`src/pages/Login.tsx`. Split screen: product claim and hero image on the left,
the form on the right, language selector top-right. Google button and email +
password. **No validation and no service**: any submit authenticates.

## Journey 2 — Onboarding (a conversation with Buddy)

`src/pages/onboarding/BuddyRoom.tsx`. Not a form and not a wizard — one room,
one balloon, one field, and Buddy asking. Four stages:

| Stage | Buddy asks | Input | Writes |
| --- | --- | --- | --- |
| `name` | what to call the user | free text | `profile.name` |
| `role` | what they do | 9 role chips (`src/lib/roles.ts`) | `profile.role` |
| `tools` | what they work in | multi-select chips derived from the role, plus free text | `profile.tools` |
| `ready` | — | one button, "Start your journey with Klax" | completes |

Details that are decisions, not accidents: the tool list is **derived from the
role** (`BY_ROLE` in `src/lib/tools.ts`) so an HR user is not offered a
developer's stack; chosen tools drop into the input as removable tokens and
leave the chip list; the arrow commits typed text and advances on empty; and
the tools list is **self-reported context, not an integration list** — nothing
is connected. Icons are generic marks on purpose: real brand logos are
third-party trademarks and would need a licensing review.

## Journey 3 — Home

`src/pages/Home.tsx`. Grid: left nav `248px` · agent rail · work. `min-w-1200px`
with horizontal scroll below that.

Buddy's phases on this screen (`BuddyPhase` in `BuddyFloat.tsx`):

```
roaming ──click into composer──► diving ──620ms──► inside ──900ms──► attached
   ▲                                                                    │
   └───────────── click Buddy / choose another agent ───────────────────┘
```

- `roaming` — docked above the greeting, draggable anywhere (pointer or arrow
  keys), balloon leaves from his right side only.
- `diving` → `inside` — Buddy enters the box; the box pulses once.
- `attached` — Buddy sits in the recipient chip. The prompt is addressed to him.
- Choosing another agent releases him, because the perch means "Buddy is
  reading this" and the chip would then say two different things.

The composer (`src/components/home/Composer.tsx`) is one rounded container with
a single toolbar row: recipient selector, attach, settings, three task options,
model, mic, send. **Sending is not wired** — no submit handler, and therefore
deliberately no Enter-to-send.

The agent rail (`src/components/layout/AgentRail.tsx`) sits between the nav and
the work, collapsible, listing agents with status dots.

## Journey 4 — Creating an agent

`src/pages/agent/CreateAgent.tsx`, opened from the rail's "New agent" or the
recipient menu. Three columns: sections down the left, Buddy asking in the
middle, the agent as its users will meet it on the right (inert — a preview
that takes input invites you to use something that does not exist).

Eleven steps in `src/lib/agentDraft.ts`. **Three are required** — name,
description, visibility — and after the third Buddy asks whether to carry on
rather than marching through the remaining eight (model, base prompt,
knowledge, tools, skills, sub-agents, greeting, guardrails), all of which have
working defaults. PRODUCT.md's "configuration is available but never required"
is kept or broken here.

Defaults carry reasoning: **Auto** is the model (vendor neutrality is a product
promise, and nobody should need to know what a model is to start), and **all
guardrails are on** (a guardrail should be removed deliberately, never
forgotten into place).

## Where the truth lives

| Path | Holds |
| --- | --- |
| `src/styles/tokens.css` | every design value, one Tailwind `@theme` block |
| `src/index.css` | Tailwind entry, `@font-face`, all Buddy CSS, browser surfaces |
| `src/i18n/en.ts` | **source of truth for all UI copy**; `de.ts` is a partial overlay |
| `src/lib/agents.ts` | `BUDDY` + `FIXTURE_AGENTS` (six invented rows) |
| `src/lib/agentDraft.ts` | the eleven steps and their options |
| `src/lib/tools.ts` / `roles.ts` | onboarding's role → tools mapping |
| `src/lib/buddyScript.ts` | Buddy's opening beats on Home |
| `src/lib/profile.ts` | `Profile`, localStorage, `firstName` |
| `src/components/buddy/` | the character: presence, dialogue, voice, gaze, float |
| `.impeccable/surfaces/` | the direction contract per surface |

## Rules a contributor will otherwise break

- **No raw values in components.** Colours, radii, shadows, type — tokens only.
  Colours are pinned by the client and trace to Figma variables; type, shape
  and density are this project's own direction.
- **No literal UI copy in components.** Add the key to `en.ts`, call
  `t('some.key')`. Proper nouns (tool names) stay untranslated.
- **Grey/400 `#888888` is not a text colour** — 3.48:1, below AA. This
  regressed twice. Use Grey/500.
- **Never animate layout properties** (`width`, `height`, `left`, `top`).
  Transform and opacity only; the rail animates `grid-template-columns`, the
  meter uses `scaleY()`. Easing is `cubic-bezier(0.16, 1, 0.3, 1)`; every
  animation needs a `prefers-reduced-motion` path.
- **Resting states declare their own opacity** — never rely on an animation's
  start frame for visibility. Buddy's peek was invisible three times this way.
- Hit areas 28px minimum (24px is the WCAG 2.2 AA floor; 28 leaves zoom
  headroom).
- Tailwind v4 **fails silently on unknown utilities**. After renaming a token,
  grep for the old name — a typo produces no error and no style.

## Current state

Built and working: login, onboarding, home shell (nav, rail, greeting,
composer, scope chip), Buddy's full presence layer, agent creation, English and
German catalogues, WCAG AA contrast, skip link, keyboard paths.

Not built: any backend, sending a prompt, real authentication, agent execution,
tool integrations, mobile layouts (undesigned by decision — desktop-first with
a 1200px floor, scrolling below it).

Fixtures, not product content: `FIXTURE_AGENTS` is six invented agents so the
rail could be designed against realistic rows. `USE_FIXTURE_AGENTS = false`
shows the real, empty state.

## Fonts

Titles use **HEY JUNE**, a licensed display face. `src/assets/fonts/HeyJune.ttf`
is deliberately **excluded from this handoff bundle** — passing it to a third
party is redistribution, and its EULA has not been checked for that. The
`@font-face` in `src/index.css` tries `local('HEY JUNE')` first, so a machine
with the font installed still renders correctly; everywhere else the `.display`
class falls back to the body stack. Body text is Poppins, loaded from Google
Fonts in `index.html`.
