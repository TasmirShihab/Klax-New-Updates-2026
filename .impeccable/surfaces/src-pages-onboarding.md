---
version: 1
slug: "src-pages-onboarding"
primary_target: "src/pages/onboarding"
related_targets: ["src/components/buddy"]
---

Scope: the onboarding flow (`src/pages/onboarding/`) — three steps, welcome to
role, ending on the home screen. Visitor mode: Operate. The Klax visual world is
established (Figma `2TLmMnq52b7yZQOM2s6mgp`, reference node `7740:43784`) and is
inherited unchanged; this surface adds no new identity.

Audience: non-technical business staff, first run, before any work exists.
Job: tell Klax who they are with the least possible ceremony, and meet Buddy.
Constraints: multi-language copy (no fixed-width labels), WCAG AA floor,
desktop-first 1920 baseline, no backend — answers persist to localStorage.

## Direction contract

THESIS: Onboarding is Buddy's introduction of itself, not a form the product
puts in front of the user. It refuses the category default of a progress-barred
multi-step wizard with a card per field; there is no step counter, one question
occupies the whole panel, and Buddy asks each one in first person.

OWN-WORLD: The established Klax world. Grey-50 panel inset on the near-white
canvas, hairline grey-100 borders, pill controls, HEY JUNE display for what
Buddy says, Poppins for everything else. Brand yellow is Buddy's colour and is
therefore spent only on Buddy and the primary action — never as decoration.

STORY: The user understands that Buddy is a character who will do their work,
believes the product knows them by name, and answers two questions to get to a
composer they can type into.

FIRST VIEWPORT: One centred column inside the inset panel. Buddy's face at the
optical centre, its line directly beneath in display type, the single control
below that — arrow, field, or chip set. Back affordance top-left of the panel,
secondary escape hatch far below the primary action. Nothing else on screen.

FORM: Shaped directly from the user's three reference screenshots plus the
designed Buddy pattern in Figma section `5437:99212`. No concept roll — the
request is precisely specified, which this reference excludes from the seed.

FINISH: unreviewed and undocumented is unfinished; this build ends with the
finish review, the verdict, DESIGN.md, and every shipping raster carrying its
provenance
