---
# Machine-readable token layer (DESIGN.md spec). Mirrors src/styles/tokens.css.
# Colours are pinned by the client and trace to the Figma variables in file
# 2TLmMnq52b7yZQOM2s6mgp; type, shape and density belong to this project's own
# direction. Change tokens.css first, then here.
name: Klax
source:
  figma_file: 2TLmMnq52b7yZQOM2s6mgp
  figma_scope: palette only
  tokens_css: src/styles/tokens.css
  direction: .impeccable/surfaces/src-pages-home.md
colors:
  brand: "#F9FF2E"
  brand-tint: "#FCFEE8"
  canvas: "#FDFDFC"
  surface: "#FFFFFF"
  surface-sunk: "#F6F6F6"
  # Chosen list row: grey-100 at 55% on white.
  surface-selected: "#F2F2F2"
  text-primary: "#3D3D3D"
  text-muted: "#6D6D6D"
  text-subtle: "#888888"
  text-strong: "#000000"
  rule: "#E7E7E7"
  rule-strong: "#D1D1D1"
  # Inline links in running text (agent chat terms). Always underlined.
  link: "#165DFF"
  grey-50: "#F6F6F6"
  grey-100: "#E7E7E7"
  grey-200: "#D1D1D1"
  grey-400: "#888888"
  grey-500: "#6D6D6D"
  grey-600: "#5D5D5D"
  grey-800: "#454545"
  grey-900: "#3D3D3D"
  # Admin usage status — proposed, pending client sign-off.
  alert: "#B42318"
  alert-tint: "#FEF3F2"
  caution: "#B54708"
  caution-tint: "#FFFAEB"
  success: "#067647"
  success-tint: "#ECFDF3"
  # Admin Usage charts — proposed, pending client sign-off.
  chart-1: "#0E8F86"
  chart-2: "#E08A00"
  chart-3: "#B93A1E"
  chart-4: "#6D5BD0"
  # Agent avatar illustrations, and your messages in that agent's conversation
  # — proposed, pending client sign-off.
  avatar-indigo: "#2F5BE0"
  avatar-violet: "#7357F0"
  avatar-plum: "#8E3FB5"
  avatar-sky: "#0B83D9"
  avatar-teal: "#0E8F86"
  avatar-green: "#16814B"
  avatar-amber: "#C96F00"
  avatar-coral: "#DC4A38"
  avatar-pink: "#CF2F86"
  avatar-ink: "#3D3D3D"
  # Your message bubble: the agent's avatar colour, deepened 15% toward black.
  # This is the fallback when an agent has none.
  you: "#3D3D3D"
fonts:
  sans: "Poppins"
  display: "HEY JUNE"
type:
  # Published Figma text styles.
  sm-regular: { size: "14px", line: 1.2, weight: 400, tracking: 0 }
  sm-medium: { size: "14px", line: 1.6, weight: 500, tracking: 0 }
  # Raw values from the reference frame.
  xs: { size: "12px", line: 1.4 }
  base: { size: "16px", line: 1.6 }
  lg: { size: "18px", line: 1.4 }
  title: { size: "24px", line: 1.4, weight: 500 }
  stat: { size: "28px", line: 1.2, weight: 500 }
  display: { size: "36px", line: 1.1, tracking: 0, family: "display" }
  greeting: { size: "clamp(28px, 17.6px + 1.8vw, 36px)", line: 1.5, tracking: 0, family: "display" }
rounded:
  xs: "8px"
  control: "10px"
  card: "14px"
  composer: "18px"
  chat: "20px"
  pill: "999px"
shadows:
  resting: "0 1px 2px 0 rgb(61 61 61 / 0.04)"
  lifted: "0 8px 28px -10px rgb(61 61 61 / 0.16)"
  chat: "0 4px 20px 0 rgb(61 61 61 / 0.04), 0 0 0 0.5px rgb(61 61 61 / 0.16)"
  chat-focus: "0 4px 20px 0 rgb(61 61 61 / 0.08), 0 0 0 0.5px rgb(61 61 61 / 0.3)"
---

# Klax design system

**Visual authority is this document and the code, not the Figma file.** The
client released Figma `2TLmMnq52b7yZQOM2s6mgp` as the design reference and
pinned only its palette. Every colour below still traces to a Figma variable;
type, shape, density and composition belong to the direction recorded in
`.impeccable/surfaces/src-pages-home.md`.

The direction in one line: **the prompt is the centre of gravity and nothing
crowds it.** Klax reads as one calm surface that takes work off the user's
hands, not as an instrument panel they operate.

## Where things live

| Path | Holds |
| --- | --- |
| `src/styles/tokens.css` | every design token, as a Tailwind v4 `@theme` block |
| `src/components/ui/` | primitives shared across screens (`Icon`, `TintIcon`, `IconButton`) |
| `src/components/layout/` | app chrome (`LeftNav`, `AgentRail`, `SkipLink`) |
| `src/components/home/` | the home surface's composition |
| `src/components/buddy/` | Buddy's presence layer |
| `src/assets/icons/` | Figma-exported SVGs, one file per icon |

**Rule:** components never hardcode a hex, radius, shadow or font size. They
reference a token. If a value is missing, add the token first.

## Colour — pinned by the client

| Figma variable | Token | Value |
| --- | --- | --- |
| Brand/300 * | `--color-brand-300` | `#F9FF2E` |
| Brand/50 | `--color-brand-50` | `#FCFEE8` |
| Base/Black | `--color-black` | `#000000` |
| Base/White | `--color-white` | `#FFFFFF` |
| Grey/50 … Grey/950 | `--color-grey-*` | `#F6F6F6` … `#000000` |

Surfaces and rules derive from those: `--color-canvas` `#FDFDFC`,
`--color-surface` `#FFFFFF`, `--color-surface-sunk` `#F6F6F6`,
`--color-rule` `#E7E7E7`, `--color-rule-strong` `#D1D1D1`.

**Where colour is allowed to speak:**

- **Brand yellow belongs to Buddy**, to the active task option, and to the
  agent that is running right now. Nowhere else, and never behind text —
  yellow on white is ~1.1:1. The one place it touches text is the working
  shimmer (`.text-working`): a yellow–ink–yellow band sweeping through the
  title of a chat whose agent is working, and through the agent's name while
  its group is folded. It always ships with a screen-reader "working" label,
  and under reduced motion it becomes ink text with a static yellow underline.
- **Ink black carries the one committing action** per surface: the send button.
  It is the only filled circle in the interface besides Buddy.
- Everything else is greys on near-white.
- **`Grey/400` is not a text colour.** It measures 3.48:1 on the canvas and
  fails AA; it is for borders and icons. Secondary text starts at `Grey/500`
  (5.1:1). This regressed twice — once from Figma, once during a re-skin.

## Type — the client's own system

Typography is pinned alongside the palette. Both faces and both published text
styles come from Figma `2TLmMnq52b7yZQOM2s6mgp`.

| Figma style | Token | Value |
| --- | --- | --- |
| Text sm/Regular | `--text-sm` + `--leading-tight` | Poppins 400, 14px, 1.2, tracking 0 |
| Text sm/Medium | `--text-sm` + `--leading-relaxed` | Poppins 500, 14px, 1.6, tracking 0 |
| body / placeholder | `--text-base` + `--leading-relaxed` | Poppins 400, 16px, 1.6 |
| greeting | `.display`, `--font-display` | HEY JUNE 400, 36px, 1.1, tracking 0 |

Two registers, one family: 1.2 line-height is the Regular register, 1.6 the
Medium one. Both are published styles, not choices, so they keep their exact
values — including `letterSpacing: 0`, which is why nothing in the system
tracks display type tighter.

**HEY JUNE is titles only.** It is the display face for `.display` — the
greeting and every onboarding question — and never for body, labels or
controls. The client supplied the file and it lives at
`src/assets/fonts/HeyJune.ttf` (41KB).

Two notes on it:

- The `@font-face` lists `local('HEY JUNE')` **before** the bundled url, so a
  machine with the font installed uses it without a download.
- It ships as a **TTF** because no woff2 toolchain exists on this machine.
  Convert with `woff2_compress` when a build step can run it and swap the url —
  woff2 would cut it roughly in half.
- **It is a licensed face.** Whether it belongs in the repository is a
  licensing decision, not a technical one; check the EULA before it is
  committed or distributed.

**Poppins has no tabular figure set.** `.figures` requests `tnum` and it is a
no-op on Poppins, so the agent rail's schedule column earns its alignment from
a fixed width and right alignment instead. Never rely on the font feature alone
to keep a column of times straight.

## Shape and elevation

Generous and soft: `--radius-xs` 8px, `--radius-control` 10px,
`--radius-card` 14px, `--radius-composer` 18px, `--radius-pill` 999px.

Two shadows only — `--shadow-resting` for the prompt container, and
`--shadow-lifted` for things that genuinely float (menus, Buddy's speech
bubble). Both carry an offset and a blur; a zero-offset halo is decoration.
The chat box has its own pair, `--shadow-chat` and `--shadow-chat-focus`: a
half-pixel hairline with a soft lift under it.

**Chat box.** The box is 672px wide and 120px tall on home, and
752px by 102px in a chat, `--radius-chat` 20px, 14px inside, 14px/24px text,
32px controls with an 8px radius. The greeting is `--text-greeting` at 1.5, 24px above
what follows.

## Buddy

Buddy is the product's character and its own component family — see
`## Buddy (the superagent)` in `PRODUCT.md` for the product truth behind it.

| Piece | Path | Notes |
| --- | --- | --- |
| `BuddyFace` | `src/components/buddy/BuddyFace.tsx` | inline SVG from `src/assets/img/buddy.svg`, at 28 / 56 / 96 / 132px |
| `BuddyFloat` | `src/components/buddy/BuddyFloat.tsx` | the floating presence: Buddy + speech bubble + beat dots |
| `BuddyProvider` / `useBuddy` | `src/components/buddy/BuddyContext.tsx` | presence state above the router, for screens that hand Buddy something to say |
| `buildBuddyScript` | `src/lib/buddyScript.ts` | the conversation, per business function |

Rules:

- **Buddy is inline SVG, never an image tag.** The eyes are separate shapes so
  they can act; the yellow radial gradient is Buddy's own glow, and its inner
  stop is bound to `--color-brand-300` so a brand change carries.
- **Buddy does the greeting out loud.** A screen where Buddy is present must not
  also carry a static greeting headline — that says the same thing twice, which
  is why the home screen's "Afternoon, name!" line was removed.
- **Eyes:** blink out of step when idle, blink faster while speaking, hold a
  squint while thinking. This is what stops Buddy reading as a logo.
- **Buddy moves between anchors, it does not follow the cursor.** Five anchors
  in `BuddyFloat`, confined to the open bands above and below the composer, so
  Buddy never covers the thing the user is trying to type into. Travel is
  1500ms `cubic-bezier(0.16, 1, 0.3, 1)` — a walk, not a snap.
- **Position is a `transform`, never `left`/`top`.** Translation is composited;
  animating layout properties forces layout on every frame of the walk. No
  `will-change` at rest either — it is a hint for a known-expensive animation,
  not a baseline.
- **Two layers, so nothing fights over `transform`.** `.buddy-float` owns
  position; `.buddy-body` owns the character's scale and opacity per phase. One
  element cannot hold both a translation and a dive scale.
- **Position is resolved in a layout effect, not during render.** It comes from
  measuring the field and the composer, which React cannot derive during render
  and will not re-render for. The first placement is instant
  (`.buddy-float--instant`); only later moves travel.
- **Visibility never depends on an animation having run.** Resting states declare
  their own `opacity`, and `buddy-surface` animates shape only. An animation
  that is disabled, throttled in a background tab, or unsupported must not be
  able to leave Buddy invisible — this bug shipped twice before the rule existed.
- **Brand yellow belongs to Buddy** and to the single primary action of a
  screen. Never decoration, never behind text — yellow on white is ~1.1:1.
- **Conversation, not notifications.** Beats auto-advance every 7s, pause on
  hover or focus, and stop entirely once the user takes control. `Not now`
  dismisses Buddy for the session.
- **Buddy can be picked up.** The face is the drag handle (pointer events, so
  touch works) and also takes arrow keys when focused, 24px per press. A
  hand-placed Buddy outranks both the anchors and the composer perch: if the
  user moved it, it stays moved. Buddy is re-clamped into view on resize.
- **The composer choreography.** The first time the user focuses the composer,
  Buddy dives into the box (560ms, ease-in-out, shrinking to 0.24 and fading),
  the box pulses once in brand yellow (`.composer--awake`, 900ms), then Buddy
  surfaces behind the box's top-right corner and watches. It runs **once** per
  session; after that Buddy stays perched. The content column sits at `z-10`
  above Buddy's field, which is what makes the perch read as *behind* the
  corner rather than pasted on top of it.
- **Buddy stops talking once it is at the composer.** The bubble and the
  auto-advance only exist in the `roaming` phase — a character watching you
  type should not also be pitching.
- **"Not now" ends the conversation, never Buddy.** Dismissing hides the bubble
  and sends Buddy to the composer perch; it must never unmount Buddy. A
  character that disappears for the rest of the session cannot be there to
  watch you type. The same applies when the script runs out: the bubble needs a
  beat, Buddy does not.
- Buddy's speech reaches assistive tech through one `aria-live="polite"` region,
  not through the animated bubble.
- All Buddy motion stops under `prefers-reduced-motion`; Buddy then arrives at
  each anchor instead of travelling, and stays fully legible. The reduced-motion
  block lists **one rule per element, not per phase** — the wrapper owns every
  position change, so killing its transition covers roaming, pinned, dragged and
  perched alike. The old per-phase list had omitted `--pinned`, which let a
  hand-placed Buddy animate for users who asked for no motion.

## Onboarding

Three steps — welcome, name, role — in `src/pages/onboarding/`. The direction
contract lives in `.impeccable/surfaces/src-pages-onboarding.md`.

- `OnboardingShell` is the inset grey-50 panel with a hairline border and a
  corner back affordance. Deliberately **no step counter or progress bar**:
  Buddy is asking, not a wizard.
- One question per screen, centred column, single control.
- Chip selection is never colour alone — the selected chip gets brand fill,
  an ink border, and a check glyph, and reports `aria-pressed`.
- Focus rings are ink (`--color-grey-900`), not brand, for contrast reasons.
- Answers persist through `src/lib/profile.ts` (localStorage; swap for an API
  when a backend exists).

## Icons

Two ways to render an exported Figma SVG, and the choice is about state:

| Component | Use for |
| --- | --- |
| `Icon` | images that must keep their own colours — the logo, the flag, the avatar |
| `TintIcon` | glyphs inside controls, so they inherit `currentColor` |

`TintIcon` renders the SVG as a CSS mask filled with `currentColor`. The
exported files bake their colour in, which means an `<img>` glyph can never
respond to hover, active or disabled state — the button could only change its
background while the icon stayed put. Masking keeps the drawn geometry exactly
as exported and hands colour back to CSS.

Two traps, both of which silently drop the declaration and leave a **filled
square** where the glyph should be:

1. the `mask` shorthand does not parse reliably — use the longhands;
2. Vite inlines small SVGs as data URIs, and `url(data:image/svg+xml,<svg …>)`
   unquoted is invalid CSS. The URL must be quoted.

**One row, one weight, one ink.** The exported set was inconsistent: box
controls were drawn in `#3D3D3D`, task options in `#6D6D6D`, and three icons
shipped with no `stroke-width` at all so they rendered at 1 beside neighbours at
1.5. Stroke widths are normalised in the asset files (1.2 on the 16px viewBox,
which is optically equal to 1.5 at 20px); ink now comes from the control.

## Composer

`src/components/home/Composer.tsx`, with the task options in
`src/components/home/composerModes.ts`.

Everything the box can do lives in **one toolbar row**: attachment and prompt
settings, then the four task options, then model / voice / send. The options
are inside the input because picking one changes what the box is for.

- **Options are icon toggles, not labelled chips.** Labels do not fit beside the
  model selector at 674px. Each button carries its name as `aria-label` and
  `title`, and the placeholder states the active mode in words, so the meaning
  never rests on the icon alone.
- **Pressing the active option again clears it.** State is reported with
  `aria-pressed`, and the selected option is marked by a brand fill *and* an ink
  border — never colour alone.
- **The placeholder is the mode's own question:** "Describe the image you want.",
  "What should I look up?". Default is "How can I help you today?".
- **This row has no spare width.** It measures 672px inside a 674px box. The
  option group is fixed-size and the model label truncates at 96px, because that
  label is translated and text expansion must not push the row wide. Verified
  with a long German string.
- **Every button in the box is the same control**: 32px target, 20px glyph, pill
  hit area, transparent border that becomes `Grey/200` on hover. Uniform sizing
  is what makes a row of mixed-purpose icons read as one set rather than a pile
  of assets. The shared `ToolButton` in `Composer.tsx` enforces it.
- A **20px rule**, not a full-height border, divides the box's own controls from
  the task options — a short mark divides; a full-height line draws a column.
- **Send is drawn from tokens, not shipped as an asset.** The exported
  `send.svg` was a grey disc with an off-palette `#909090` arrow — a primary
  action that looked disabled in every state and could never take the brand
  fill. It is now a real button: brand fill with an ink arrow when it can send,
  `Grey/100` with a `Grey/500` arrow when it cannot, inverting on hover.
- **Send has a real disabled state**, disabled until the field holds something
  other than whitespace, with `cursor: not-allowed`. Its glyph stays at 4.18:1
  on its own fill.
- **The field grows with the prompt** to a 168px ceiling, then scrolls. A fixed
  two-line box turns anything longer than a sentence into a peephole, which is
  the wrong shape for "describe what you want done".

### The recipient control

The row's first slot is **who**, not what: an agent selector whose value is
Buddy by default (`src/components/home/AgentSelector.tsx`). It replaced the
plus; attachment kept its function beside prompt settings. See
`## Buddy (the superagent)` in PRODUCT.md for the principle.

- Buddy is drawn as its own face here, not as an avatar — the character and the
  agent list share one control instead of competing for the same job.
- The menu opens **above** the control, since the composer sits low on the
  screen; it is a `listbox` with `aria-expanded`/`aria-selected`, closes on
  Escape or outside pointer, and returns focus to the trigger.
- The placeholder follows the recipient: Buddy gets "How can I help you today?",
  a named agent gets "Ask <name> to…".
- **The empty state is honest.** No agents ship with the product, so the menu
  says "No agents yet. Describe a job and Buddy will build one" and offers
  Create an agent. Inventing example agents would teach the wrong thing about
  what the product currently does.

### Buddy's landing — the focal moment

Clicking into the box runs one authored sequence, and it is the only place in
the app that gets one:

1. **dive** (620ms, ease-in-out) — Buddy travels to the *recipient slot*, not
   the box centre, shrinking as it goes;
2. **glow** (900ms) — the box pulses once in brand yellow;
3. **land** — the chip takes over, Buddy's face settling with an overshoot, and
   the floating layer renders nothing at all.

It is shared-element continuity: the same Buddy the user was talking to becomes
the agent the box is addressed to. That is the whole philosophy in one motion —
which is why Buddy dives to the slot and never merely fades out. Two Buddies
cross-fading would break it.

Opacity is never animated anywhere in Buddy's motion. Shape only, so an
animation that does not run can never leave Buddy invisible.

### Run mode and scope

Two controls the reference (Kimi's composer) contributed, kept because each
answers a real question the prompt alone cannot:

- **Run mode** is a segmented `radiogroup` — *Agent* or *Agent Swarm* — not a
  dropdown. There are exactly two answers, both worth reading, and the choice
  changes what the prompt means; a menu would hide half of that behind a click.
- **Scope** sits *below* the container as a quiet chip ("Working in Project
  001"), because it is a standing condition of the session rather than part of
  the sentence being written.

### Resting and engaged

The box has two states, and the switch is Buddy's dive — it opens up as Buddy
resurfaces (`engaged` follows the `peeking` phase), so the reshape reads as the
box answering Buddy rather than as a click effect.

| | Resting | Engaged |
| --- | --- | --- |
| field | 58px | 96px, same 168px ceiling |
| toolbar | 59px, hairline top rule | 72px, no rule |
| tool buttons | 32px, borderless until hover | 40px outlined circles |
| task-option divider | hairline rule | none — the circles separate themselves |
| send | 32px circle | 68x40 pill |

The resting state stays faithful to Figma node `7740:43784`. Engaged is the
state the design file does not draw yet: outlined circles and a pill-wide send,
so the primary action stops reading as one more icon in a dense strip.

Both states are verified to fit the 674px box with **no overflow in either
locale** — the engaged row is wider, and German's "Automatisch" is the long
label that would break it first.
- **The composer carries no drop shadow and no backdrop blur.** A hairline
  (`Grey/100`) separates the toolbar strip from the field. A backdrop-filter
  there samples the canvas and brand glow behind the box and reads as grey haze.
- **Focus is a box-level treatment, not a ring on the field.** The global ink
  focus ring is correct for standalone controls and wrong inside a clipped,
  rounded container — it rendered as a hard near-black line across the bottom
  edge. `.composer:focus-within` moves the border to `Grey/400` instead: one
  control, still above the 3:1 floor for a non-text indicator.
- Buddy's agent suggestions set the mode to Create agent and seed the text.
- The box changes height with content, so anything positioned against it —
  Buddy's corner perch — observes it with a `ResizeObserver` rather than
  measuring once.

## Internationalisation

`src/i18n/` — `en.ts` is the source of truth, other locales are **partial
overlays** on it, and a missing key falls back to English rather than to a key
name or a blank.

- **No literal UI copy in components.** Everything goes through `t()`, including
  every `aria-label`, `title` and `placeholder`, and including Buddy's entire
  conversation — all 90 per-team suggestion strings live in the catalogue, not
  in `buddyScript.ts`, so a translator can reach them.
- **Stored values are stable ids, never labels.** A profile saved in German
  resolves to the same team in English: `RoleId` is `'marketing'`, not
  `'Marketing'`.
- **The picker only lists locales that exist.** It is built from `LOCALES`, so
  it cannot advertise a language the product cannot serve. It is a native
  `<select>` overlaid transparently on the styled row, which buys the platform's
  keyboard and screen-reader behaviour for nothing.
- **Languages are listed in their own language** (English, Deutsch).
- The choice persists to `localStorage` and sets `document.documentElement.lang`.
- German is deliberately partial to prove the overlay works; the type
  (`DeepPartial<Catalogue>`) makes a half-finished locale legal.
- **Test expansion, not just translation.** German is the long-string check:
  "Auto" becomes "Automatisch", which is why the model label truncates at 96px.
  Verified — the toolbar still measures 672px in both locales.

## Hit areas

WCAG 2.2 AA (2.5.8) requires 24x24 CSS px. Targets are **28px**, not 24, so
browser zoom and sub-pixel layout cannot round a control under the floor —
measured 23.52px at 98% zoom when they were set to exactly 24.

The hit area is padding, never paint: Buddy's carousel dots are still 5px marks
inside 28px buttons. Never grow the visual to satisfy the target.

## Responsive floor

Desktop is the designed scope (1024-1920 all verified). Below 1024 the app
**scrolls** rather than clipping: the shell is `overflow-x-auto` around a
`min-w-[1024px]` frame. The previous `overflow-hidden` hid the composer with no
scrollbar to reveal it — content that is silently unreachable is worse than
content that needs scrolling. Mobile layouts remain undesigned by decision.

## Landmarks and skip link

- The sidebar is an `<aside>`; the navigation inside it is a real `<nav>` with
  an `aria-label`, so screen-reader users can jump to it by landmark.
- A skip link is the **first tab stop**, jumping past the sidebar to the
  composer — the thing the user came to use. It carries an `id`
  (`klax-composer`) for that reason.
- The skip link is written as an explicit `.skip-link` rule, **not** composed
  from `sr-only` / `not-sr-only` utilities. Two traps found the hard way:
  `focus:not-sr-only` emitted no CSS at all in this Tailwind setup, so the link
  stayed clipped while focused; and a hand-rolled `.sr-only` in `index.css`
  loads after the utility layer and silently beats it. Use Tailwind's own
  `sr-only` for hidden live regions, and this explicit rule for anything that
  has to become visible again.
- It reveals on `:focus`, not `:focus-visible` — the latter does not fire for
  programmatic focus, which would leave the link operable but unseen.

## Images

Every `<img>` carries intrinsic `width`/`height` so nothing reflows as assets
arrive. **None are lazy-loaded, deliberately:** every image on the home screen
is above the fold, and `loading="lazy"` there delays the first paint of visible
content. The two heavy ones (the avatar raster and the 2520px glow) decode off
the main thread with `decoding="async"`.

## Agent rail

`src/components/layout/AgentRail.tsx`, between the left nav and the work
itself. It answers one standing question: **what is working for me right now.**

| | Collapsed | Expanded |
| --- | --- | --- |
| width | 64px | 320px |
| content | marks only, with a status dot | search, filters, full roster |
| purpose | see that something is running without spending canvas | find, filter, and pick an agent |

- **Buddy heads the roster in both states.** It is the agent you can talk to, so
  it sits with the ones you built rather than in a separate place. It carries no
  status dot and no badges — it is not a scheduled job.
- **Selecting in the rail sets the composer's recipient.** One fact, two
  surfaces: the rail and the composer chip never disagree. This is the same
  principle as `## Buddy (the superagent)` in PRODUCT.md.
- **Status is never colour alone.** Each state has its own shape as well as its
  own fill (`AgentStatusDot`): running is a brand-filled circle with an ink
  ring, scheduled a rotated square, idle a hollow ring, failed a solid ink dot.
  It survives greyscale and colour-blind vision, and every dot carries a
  screen-reader label.
- **Brand yellow marks `running` only** — the one state that is happening as you
  look at it — plus the active filter. Elsewhere in the rail it is absent.
- **A user agent gets a monogram tile, not a face.** A saved configuration has
  no face, and inventing one would dilute the single character the product has.
- **Filters scroll, they do not wrap.** A wrapping filter row moves the list's
  start position whenever a label grows in another language; German's "Braucht
  Aufmerksamkeit" is the case that proves it. The row's scrollbar is hidden —
  it is chrome nobody asked to see.
- **The desktop floor moved 1024 -> 1180px.** The rail adds 320px when expanded
  and the composer is a fixed 674px, so the old floor would have squeezed it.
- **Opening the rail animates a grid track, not the rail's width.** The shell
  (`.app-shell`) is a three-track grid — nav, rail, work — and the transition
  runs on `grid-template-columns`. Animating the rail's own `width` thrashes
  layout on every frame; the detector flags it, and the same rule already
  applies to Buddy's movement.

Structure follows the reference the user supplied (Suno's library panel):
header, search, filter chips, then rows of mark + title + description + badges.
The palette does not — this is the Klax light world, not the reference's dark
one.

### Fixture data

`FIXTURE_AGENTS` in `src/lib/agents.ts` is **six invented agents**, present so
this rail could be designed and reviewed against realistic rows. It is not
product content. `USE_FIXTURE_AGENTS` is the single switch; set it to `false`
to see the product's real state — no agents, and the honest empty states the
rail and the recipient menu both already carry. None of this may reach customer
copy or screenshots.

## Known gaps

1. **Icons outside the composer are still flat SVGs with baked colour** and
   cannot be tinted per state. The composer's icons are done — see the Icons
   section — and `src/components/layout/` should follow the same route.
2. **No spacing scale token set.** The screen uses 4/6/8/10/12/16/24/32px;
   Tailwind's default scale covers these, so no tokens were invented. Add a
   `--spacing-*` set only once Figma publishes spacing variables.
3. **No interaction states in the design.** Hover treatments in code
   (`hover:bg-grey-50` / `hover:bg-grey-100`) are reasonable defaults, not
   design decisions — confirm them against Figma when states are specified.
4. **No dark theme.** The file has a `Dark theme Exp` page (`3824:39296`);
   token names are already theme-ready, so dark mode becomes a second
   `@theme` block under a `[data-theme="dark"]` selector.
5. **Hidden nav groups.** "Agents" and "Recent" exist in the Figma nav at
   `opacity: 0` and are not rendered.
6. **Layout.** The Figma frame is a fixed 1920x1080 absolute layout. The
   implementation uses flex centring plus the design's deliberate `-28px`
   horizontal / `-10px` vertical offset of the content column. No responsive
   breakpoints were designed yet.

## Adding the next screen

1. Get the node: `get_design_context` with `nodeId` + `fileKey` above.
2. Diff its `get_variable_defs` output against the colour table here — add any
   new variable to `tokens.css` first.
3. Reuse `LeftNav` and the `ui/` primitives; only new composition is new code.
4. Extract anything used twice into `src/components/ui/`.

## Tooling contract

Root `DESIGN.md` is a symlink to this file. The [Impeccable](https://impeccable.style)
skill installed at `.claude/skills/impeccable/` looks for a root `DESIGN.md` and
has no setting to redirect that path, so the symlink makes it read and update
this document instead of writing a competing one.

Consequences worth knowing:

- `/impeccable document` will offer to refresh / overwrite / merge this file
  because a `DESIGN.md` already exists. Choose **merge** — an overwrite drops
  the Figma variable mapping and the gap list above.
- `/impeccable init` writes `PRODUCT.md` only; it does not touch this file.
- The YAML frontmatter is the machine-readable layer other tools consume. It
  must stay in step with `src/styles/tokens.css`; `tokens.css` wins if they
  disagree, and Figma wins over both.
