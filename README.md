# Klax

Business AI, simplified. A web app where non-technical business staff hand work
to agents — and where **Buddy**, the superagent, is the one they can just talk
to.

React 19 · TypeScript · Vite · Tailwind CSS v4

## Getting started

```bash
npm install
npm run dev     # http://localhost:5173
npm run build   # typecheck + production build
```

## What's here

| Path | Holds |
| --- | --- |
| `src/pages/` | screens — `Home`, `onboarding/` |
| `src/components/layout/` | app chrome: left nav, agent rail, skip link |
| `src/components/home/` | the home surface: composer, agent selector, run mode, scope |
| `src/components/buddy/` | Buddy's presence layer — floating, diving, attached |
| `src/components/ui/` | shared primitives (`Icon`, `TintIcon`, `IconButton`) |
| `src/i18n/` | message catalogues; `en.ts` is the source of truth |
| `src/styles/tokens.css` | every design token, as a Tailwind `@theme` block |
| `src/lib/` | agents, Buddy's script, profile persistence |

## Read these before changing the UI

- **[DESIGN.md](DESIGN.md)** (symlink to `design/DESIGN_SYSTEM.md`) — the
  design system. Colours are pinned by the client and trace to Figma variables;
  type, shape and density belong to this project's own direction. Components
  reference tokens, never raw values.
- **[PRODUCT.md](PRODUCT.md)** — durable product truth: who the user is, what
  Buddy is, and the constraints every screen inherits (multi-language, WCAG AA,
  desktop-first).
- **[CLAUDE.md](CLAUDE.md)** — conventions for working in this repo.
- `.impeccable/surfaces/` — the direction contract for each surface.

## Known state

- **No backend.** Onboarding answers live in memory, and `FIXTURE_AGENTS` in
  `src/lib/agents.ts` is six invented agents so the agent rail can be designed
  against realistic rows. `USE_FIXTURE_AGENTS = false` shows the real, empty
  state. None of it is product content.
- **Onboarding replays on every refresh** by design while it is being built —
  `PERSIST_PROFILE` in `src/App.tsx` restores real first-run behaviour.
- **Sending is not wired.** The composer has no submit action, so there is
  deliberately no Enter-to-send: a key that appears to submit but discards the
  prompt is worse than no key.
- **`src/assets/fonts/HeyJune.ttf` is a licensed display face**, used for
  titles only. Confirm its EULA permits redistribution before this repo is
  shared any wider.
- Desktop-first, with a 1200px floor. Below it the app scrolls rather than
  hiding content; mobile layouts are undesigned by decision.

## Design tooling

This project was built alongside [Impeccable](https://impeccable.style), which
is not committed here. To restore it:

```bash
npx impeccable install --providers=claude --scope=project
```
