# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary users are **non-technical business staff** — operations, marketing,
sales, HR and similar roles inside a company. They arrive with an everyday work
task (drafting, summarizing, searching internal material, kicking off a
recurring job) and they do not want to think about models, prompts, or
configuration to get it done. The product tagline states the promise directly:
"Business AI. Simplified."

A secondary builder/admin audience is implied by the Configure, Agents and Tools
surfaces, but has not been confirmed as a distinct user; do not design for it as
a separate role until it is.

## Product Purpose

Klax lets a business solve or automate **non-technical workflows** using custom
agents. A user describes work in plain language, or picks an agent someone
already built, and the product carries out the task — with model selection
handled for them rather than by them.

Success is a business workflow that previously needed a person doing repetitive
knowledge work getting done through an agent, by someone who could not have
built that automation themselves.

## Positioning

Two claims, both confirmed by the user:

1. **Custom agents automate any non-technical workflow.** The unit of value is a
   reusable, schedulable agent — not a chat session. General assistants answer
   questions; Klax's agents run the work.
2. **Model-agnostic orchestration.** Routing across model providers (surfaced as
   the "Auto" selector) is part of the product, so the business is not tied to a
   single vendor and each task can be matched to a suitable model.

The combination is the position: workflow automation reachable by people who are
not technical, without vendor lock-in.

## Buddy (the superagent)

**Buddy is the product's central character and its primary interaction model.**
This is durable product truth, not a visual flourish.

- Buddy is a **superagent**: the user brings any workflow problem to Buddy, and
  Buddy solves it or turns it into an automation. Other agents are things Buddy
  helps create; Buddy is the one always present.
- Buddy is **conversational and human-feeling**. It addresses the user directly,
  by name, in first person ("Hi Alex, I'm Buddy").
- Buddy **floats around the interface** rather than living in one panel. It
  appears next to whatever the user is doing, speaks, suggests, and withdraws.
- Buddy's form is a small yellow face with two eyes and a soft glow
  (`src/assets/img/mascot.png`; Figma node `3504:26306`). Brand yellow
  `#F9FF2E` is Buddy's colour.
- Established Buddy pattern from the Figma `buddy` section (`5437:99212`):
  Buddy's face sits immediately left of what it is saying — a titled suggestion
  card, or a section label such as "Get started with a template" — with carousel
  dots when it has several things to offer.
- The product's own word for a user-built agent is **"superagent"** (design copy:
  "Give your superagent its first task").

### One box, one named recipient

The product's central interaction principle: **the composer always shows who is
going to do the work.** By default that is Buddy — the user simply talks. Change
the recipient and the same box addresses a specific agent instead.

- Buddy is not a separate chat mode. Buddy is the **default agent**, occupying
  the same recipient control that user-built agents occupy.
- Talking to Buddy and delegating to an agent are therefore the same gesture,
  learned once. A non-technical user never has to know which "mode" they are
  in, because the recipient is named on screen rather than implied.
- Buddy remains the one that can build the others: the recipient menu offers
  "Create an agent", so the empty state teaches the product's own mechanism.
- Consequence: there is no separate agent-picker screen for running a task, and
  no second input. Anything that would add a mode to this box is wrong.

Design consequences: Buddy needs a presence layer that outlives any single
screen, states for idle / speaking / thinking / dismissed, and copy written as
speech. Because Buddy talks, its text is subject to the multi-language
constraint and must never be baked into an image.

## Operating Context

Desktop knowledge work, in a browser, during the working day, alongside the
user's other business tools. Navigation reflects the real surfaces: chat as the
entry point, plus Search, Library, Scheduled and Configure, with Projects
grouping work. The Figma source additionally defines Agents, Tools, Images,
Model Selector and Schedule surfaces.

Scheduled work is a first-class part of the context: agents are expected to run
on a recurring basis, not only on demand.

## Capabilities and Constraints

Confirmed capabilities (from the design source, implemented or specified):

- conversational entry point with quick actions — create agent, create an image,
  write or edit, web search;
- custom agent creation and configuration;
- model selection with an automatic default;
- projects, a library, search, and scheduled runs;
- tool configuration for agents;
- multi-language interface (language selector in the navigation).

Durable constraints the user made binding:

- **Multi-language UI.** All copy must survive translation and text expansion.
  No fixed-width labels, no English baked into images or icons.
- **Accessibility is a requirement, not a nice-to-have.** A WCAG target applies;
  contrast ratios and full keyboard paths are non-negotiable. *Open decision:
  the exact conformance level (AA vs AAA) has not been specified.*
- **Desktop-first, 1920px baseline.** Klax is designed for desktop knowledge
  work. Mobile is deliberately out of scope at this stage — undesigned by
  decision, not by omission.

Technical constraints from the codebase:

- React 19 + TypeScript + Vite; Tailwind CSS v4 via `@tailwindcss/vite`;
- all design values flow from `src/styles/tokens.css`, which mirrors published
  Figma variables.

Explicitly undecided product facts:

- deployment model (SaaS vs self-hosted / data residency) — not established;
- white-label or per-tenant theming — not a stated requirement;
- pricing, licensing, customer names, and any usage figures — unknown; future
  work must not invent them.

## Brand Commitments

- Product name **Klax**; wordmark at `src/assets/img/logo-klax.svg`.
- Tagline **"Business AI. Simplified."** (set in the logo lockup).
- Brand yellow `#F9FF2E` with tint `#FCFEE8`.
- Typefaces: **Poppins** for interface text; **HEY JUNE** for the display
  greeting. HEY JUNE is licensed and not in the repository — the font file must
  be supplied; until then the greeting falls back to Poppins.
- A mascot character appears next to the greeting
  (`src/assets/img/mascot.png`).
- Figma file `Klax-ai` (`2TLmMnq52b7yZQOM2s6mgp`) is the visual source of
  truth; node `7740:43784` is the reference screen.

## Evidence on Hand

- Figma design file with implemented and specified screens, including a dark
  theme exploration page (`3824:39296`).
- One implemented surface in this repository: the home / new-chat screen
  (`src/pages/Home.tsx`).
- Design system record at `design/DESIGN_SYSTEM.md`, surfaced as root
  `DESIGN.md` via symlink.

No customer testimonials, case studies, benchmarks, press, or usage data exist
in this project. Future work must not fabricate them.

## Product Principles

1. **The user should never need to understand the machinery.** Model choice,
   routing, and agent plumbing default to sensible behavior; configuration is
   available but never required to get value.
2. **An agent is the deliverable, not a conversation.** Design should push work
   toward something reusable and schedulable rather than a one-off answer.
3. **Automation must be legible.** A non-technical user has to be able to see
   what an agent will do, and what it did, without reading configuration.
4. **Vendor neutrality is a product promise.** Nothing in the interface should
   assume or advertise a single model provider.
5. **Translation and accessibility are constraints on every screen**, not a
   final-pass cleanup.

## Accessibility & Inclusion

A WCAG conformance target is required (level not yet specified — treat AA as the
working floor until confirmed). Multi-language support is a product requirement,
so layouts must tolerate text expansion and localized content.
