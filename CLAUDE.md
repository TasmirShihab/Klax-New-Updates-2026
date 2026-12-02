# Klax web app

React 19 + TypeScript + Vite, styled with Tailwind CSS v4 (via `@tailwindcss/vite`).

## Design source

Figma `Klax-ai` (`2TLmMnq52b7yZQOM2s6mgp`) is the source of truth. Node
`7740:43784` is the reference screen and doubles as the style guide.
Read `design/DESIGN_SYSTEM.md` before touching styles or adding a screen.

There is exactly one design-system document. `DESIGN.md` at the repo root is a
**symlink** to `design/DESIGN_SYSTEM.md`, so tools that expect the root
`DESIGN.md` convention (the Impeccable skill, DESIGN.md-aware linters) read our
file rather than generating a second, divergent one. Its YAML frontmatter is the
machine-readable token layer; the prose below it is the human layer. Never
create a separate root `DESIGN.md`, and never let a tool overwrite it wholesale
without reviewing the diff — the frontmatter must stay in step with
`src/styles/tokens.css`.

## Conventions

- All design values live in `src/styles/tokens.css` as a Tailwind `@theme`
  block. Components reference tokens — never a raw hex, radius or shadow.
- Icons are Figma-exported SVGs in `src/assets/icons/`, rendered through
  `src/components/ui/Icon.tsx`.
- Structure: `ui/` primitives, `layout/` app chrome, `<screen>/` composition,
  `pages/` screens.

## Commands

- `npm run dev` — dev server on port 5173
- `npm run build` — typecheck + production build

<!-- blocks-skills:start -->
## SELISE Blocks

For Blocks work in this repo, read [AGENTS.md](./AGENTS.md) and follow the Blocks section there.

This block scopes Blocks rules only; it says nothing about the rest of this file. Keep Blocks
guidance in `AGENTS.md` rather than duplicating it here — a second copy will drift.
<!-- blocks-skills:end -->
