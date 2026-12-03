---
name: "{{PRODUCT}}"
description: "{{One-line visual direction, e.g. calm workspace where data is the main visual}}"
---

# Design System: {{PRODUCT}}

{{Two sentences: the visual idea and the one thing every screen must make obvious.}}

Design source: {{team identity, or one or two real products the user picked as references}}.
Taken from each reference: {{per reference: what is borrowed (density, type, colour roles,
layout of the main task) and what is deliberately not}}.
Review revision: {{identifier shared with the catalog}}. Catalog: {{local entry and P0 deep link}}.
Status and scope: {{proposed, or accepted by the user for specific surfaces and decisions}}.

The catalog reads candidate values from its review stylesheet. Once accepted, implemented values
live in `src/shared/styles/tokens/`. Use `npm run tokens:export -- --print` to inspect them.
This document explains when to use each role and what the user should see or be able to do.

## 1. Overview

- **Register:** product UI. {{Density: calm, standard or dense, and why for these users.}}
- **Layout:** the site uses the full screen width. Pages have no `max-width`; padding is
  `--space-page` and `--space-page-wide` from 75rem. Width is filled by the task's own
  structure: list with detail where users compare, filters with results where they narrow, a
  sidebar only when the product has navigation for it. Grids use `minmax()` and `fr`. Only prose (`--prose-measure`) and a
  single field (`--field-max-width`) are capped.
- **Breakpoints:** 30, 48, 64, 75, 90 and 120rem, the same values in `matchMedia`.
- **Motion:** identify what each transition tells the user. Specify the timing and reduced-motion
  behavior in the interaction table below. Shared components use the motion tokens.
- **Themes:** light and dark only, no system option in the switch; the system theme until the
  user picks, applied before first paint. Components never know
  the theme: they read the semantic layer only.

## 2. Colors

Components use semantic tokens only; palette tokens (`--neutral-*`, `--accent-*` and the like) stay
inside `tokens/`. Every semantic token exists in both themes.

| Role | Token | Meaning | Where |
|---|---|---|---|
| Page | `--surface-base` | background of the app | body, page |
| Raised | `--surface-raised`, `--surface-raised-hover` | content on top of the page | cards, panels |
| Sunken | `--surface-sunken` | recessed track | segmented track, wells |
| Selected | `--surface-selected` | current choice inside a track | segment indicator |
| Text | `--text-primary`, `--text-secondary`, `--text-muted` | body, supporting, quiet | headings and body, hints, placeholders |
| Accent | `--action-primary`, `--action-primary-text` | {{what the accent means: action, selection, link}} | primary button, links, focus |
| Lines | `--border-subtle`, `--border-strong` | separation, control outline | dividers, card edge, secondary button |
| Focus | `--focus-ring` | keyboard position | the shared `:focus-visible` |
| Status | `--status-success`, `--status-warning`, `--status-danger` | {{confirmed, needs a human, failed}} | status icons with text |

Rules:

- The accent means one thing: {{action and selection}}. It never decorates.
- Status is an icon plus text, colour only reinforces it.
- Contrast is checked by `npm run rules` (`contrast`): text 4.5:1 and the focus ring 3:1 on every
  surface, in both themes.
- {{Brand rule, e.g. "warm colour only for what needs a human decision".}}

## 3. Typography

- **Sans:** `--font-sans`, {{brand font, loaded locally from `@fontsource-variable/*`}}.
- **Mono:** `--font-mono` for codes, identifiers and paths, never for prose.
- **Scale:** `--font-size-caption`, `-label`, `-body-sm`, `-body`, `-subheading`, `-heading`,
  `-heading-lg` (fluid page title). Each has a matching `--line-height-*`. No other sizes.
- **Weights:** `--weight-regular` text, `--weight-medium` controls, `--weight-semibold` headings.
- **Numbers:** tabular (`--font-numeric`) wherever values line up; formatted with `Intl` by locale.
- Page title is `PageHeader`, card titles are `Card title`; screens write no `h2`-`h6` by hand.

## 4. Elevation

- **Radii:** `--radius-sm` small marks, `--radius-md` controls, `--radius-lg` cards and tracks,
  `--radius-pill` pills and scrollbar thumbs. Nested corners stay concentric.
- **Lines before shadows:** a card is `--surface-raised` with a `--border-subtle` hairline.
  `--shadow-ring` outlines secondary controls, `--shadow-raised` lifts the selected segment,
  `--shadow-float` is reserved for popovers and dialogs.
- **Layers:** `--layer-*` only, from `--layer-raised` to `--layer-skip-link`.

## 5. Components

Everything is built from `src/shared/ui`; a screen never writes its own variant of an existing
primitive.

- **Button / ButtonLink:** `primary` for the one main action on a screen, `secondary` for the rest,
  `ghost` inside cards and toolbars. Pending keeps the width and sets `aria-busy`.
- **Card:** `title`, `eyebrow`, `description`, `actions`; `motionIndex` staggers the first load.
- **Segmented:** two to four mutually exclusive options; `display="icon"` and `"short"` keep the
  full name for screen readers.
- **States:** `Skeleton` after 200ms and held 300ms, `Spinner` after 400ms, `stale` dimming when
  data is already shown, `EmptyState` with a 48px icon, `ErrorState` with retry. `NoValue` replaces
  manual dashes.
- **Data components:** {{the product's signature data component: what it shows, which tokens it
  uses, how it reads at 375px. Add it to `shared/ui/data-display` or `entities/`.}}
- **Motion per element:** press scales to `--press-scale`; content swaps through `Swap`;
  overlays fade and scale from 0.95 at the anchor and close faster than they open; screen changes
  use View Transitions. Values: `src/shared/styles/tokens/motion.css` and `keyframes.css`.

### Interaction timelines

Record page navigation, theme, language, overlays, feedback and the product's main interaction
for the supported surfaces. Include opening and closing, reverse navigation and first paint.
State when the URL, focus, selection or preference changes and what survives an interruption.
Link each decision to a working action in the catalog. The engineering workflow and its
examples are in [motion-spec](../skills/motion-spec/SKILL.md).

| Action, input and design status | Surface and start → end | Timing, easing and phase order | State, interruption and reduced motion | Catalog action / test |
| --- | --- | --- | --- | --- |
| {{P0 action, direction, pointer or keyboard, proposed/accepted/implemented}} | {{element, property, distance, origin}} | {{token = ms, curve, delay and overlap, total ms}} | {{commit, focus/scroll/draft, repeat or cancel, fallback}} | {{link to specimen and regression}} |

For a first review, the [working reference](../skills/motion-spec/starter.md) demonstrates
page entry at 200 ms (`--dur-base`), theme reveal at 260 ms (`--dur-panel`) and language
change at 160 ms (`--dur-fast`). Each uses `--ease-out`, with zero delay. All three apply
instantly with reduced motion. Replace the example with decisions for this product at kickoff.

## 6. Do's and Don'ts

### Do:

- Fill the width with panels and data; let one primary action lead each screen.
- Take every value from a token and every text from the dictionaries.
- Give every state a designed look: loading, empty, error, stale, offline.
- Check 375, 1440 and 1920 in both themes and both languages before calling a screen done.

### Don't:

- No gradients, glows, glass or gradient text; no emoji in the interface.
- No narrow centred column, no `max-width` on pages.
- No grids of identical icon cards, no KPI tiles without a conclusion.
- No caps-lock section labels, no fake 01/02/03 numbering, no coloured side stripe on cards.
- No dash or middle dot as a separator; no `null` or "Loading..." text instead of a skeleton.
- No colour as the only signal of state; no text below 4.5:1 in either theme.
- {{Product-specific don't.}}

## 7. Identity in use

{{Link the master symbol and wordmark. Identify which belongs in the header, browser tab,
app icon and share card. Show the smallest legible version and the treatment on each background.}}

## 8. The jury's working scenario

{{Name the person, object and decision. Link the catalog entry that lets a reviewer make that
decision. Explain how the layout helps them see the relevant evidence first.}}

| Screen or domain object | Trigger and visible result | Evidence, units or source | Failure, retained context and recovery | Catalog example |
| --- | --- | --- | --- | --- |
| {{P0 step}} | {{what changes}} | {{what the person can verify}} | {{how to resume}} | {{section or route}} |

{{Describe how controls, overlays, navigation and feedback participate in this flow. Include the
relevant data, conversation, capture or live-input states. Mark concept-only surfaces explicitly.}}

## 9. Review and adoption

{{Link the keyboard path, narrow layout when supported, reduced-motion example and browser
evidence. Record open decisions, the approved revision and its scope. Link verified consumers
as the product, README and submission materials adopt that revision.}}
