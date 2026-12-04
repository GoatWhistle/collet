---
name: "Route planner"
description: "Calm engineering workspace where the route and the part geometry are the main visuals"
---

# Design System: Route planner

A quiet drafting table: neutral surfaces, the part built from its STEP faces and the route laid out as a line of stations, one per machine. Every screen makes obvious which machine does what and where each value came from.

Design source: r0 starter tokens are live. Revision r1 «strict» is proposed: the user asked for a
strict design the way a process engineer would want to see it, so r1 is derived from the documents
and the shop floor that engineers already read, not from a software product.
Taken from each reference (r1): ГОСТ 3.1118 route and operation cards give ruled cells with a
caption over each value and the run header as a title block; ГОСТ 2.303 drawing lines give two
weights, thin 1 px to separate and main 2 px for the active object and document frames; ГОСТ
12.4.026 signal colours give the only hues: blue for action and selection, green for normal,
yellow for a needed decision, red for prohibited; the narrow drawing font of ГОСТ 2.304 gives
condensed field labels, set in IBM Plex Sans (local, full Cyrillic, width axis) with IBM Plex
Mono for reference codes.
Review revision: r1 proposed. Catalog: `.local/design/r1/index.html`, served from the repository
root (`python3 -m http.server 5180 --bind 127.0.0.1`), light and dark, 375 px and wider.
Status and scope: proposed; `src/shared/styles/tokens/` stay r0 until the user accepts r1.

The catalog reads candidate values from its review stylesheet. Once accepted, implemented values
live in `src/shared/styles/tokens/`. Use `npm run tokens:export -- --print` to inspect them.
This document explains when to use each role and what the user should see or be able to do.

## 1. Overview

- **Register:** product UI. Standard to dense: engineers compare tables of operations, tools and modes.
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
| Accent | `--action-primary`, `--action-primary-text` | action and current selection | primary button, links, focus |
| Lines | `--border-subtle`, `--border-strong` | separation, control outline | dividers, card edge, secondary button |
| Focus | `--focus-ring` | keyboard position | the shared `:focus-visible` |
| Status | `--status-success`, `--status-warning`, `--status-danger` | matched or low risk, needs a human decision, blocked or failed | status icons with text |

Rules:

- The accent means one thing: action and selection. It never decorates.
- Status is an icon plus text, colour only reinforces it.
- Contrast is checked by `npm run rules` (`contrast`): text 4.5:1 and the focus ring 3:1 on every
  surface, in both themes.
- Warning colour only for what needs the engineer: medium or high risk, open questions.

## 3. Typography

- **Sans:** `--font-sans`, starter Inter Variable, provisional.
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
- **Card:** `title`, `eyebrow`, `description`, `actions`; `motionIndex` staggers a card inside a
  collection on first load. Page panels pass none.
- **Segmented:** two to four mutually exclusive options; `display="icon"` and `"short"` keep the
  full name for screen readers.
- **States:** `Skeleton`, `Spinner` and `stale` dimming follow the timings in
  [frontend/AGENTS.md](AGENTS.md) §5; `EmptyState` with an icon, `ErrorState` with retry. `NoValue`
  replaces manual dashes.
- **Data components:** the route map (`entities/run/route-map`), a WebGL2 scene drawn with
  Three.js and the product's own GLSL shaders: the blank, one station per consecutive machine
  and the finished part stand on pads in route order, joined by a chevron ribbon. Machines are
  schematic (milling centre, transport cart, inspection desk); the workpiece is extruded from
  the horizontal STEP faces. Surfaces are paper with ink edges and hatching on shaded sides;
  every colour is read from the semantic tokens (`--surface-sunken`, `--surface-raised`,
  `--text-primary`, `--action-primary`, `--status-danger`), so both themes apply. The accent
  marks only the selected station: its pad outline, the ribbon up to it and the faces its
  operations machine, narrowed to one operation when one is open. Operations without a machine
  stand on a dashed danger pad off the ribbon. Each station has a `Tile` label under it, which
  is the keyboard and screen-reader path; the canvas is hidden from assistive technology. The
  camera is fixed, the scene renders on demand and has no idle motion. At 48rem and below the
  line runs top to bottom with labels beside the stations. Without WebGL2 the screen shows the
  route flow instead. The route flow (`entities/run/route-flow`) is a low-code style diagram:
  blank, then one block per consecutive machine with its stages in order, then the finished part,
  joined by arrows. A stage is a pressable `Tile`; operations without a machine sit in a dashed
  block under the flow with the reason per machine. At 375px the flow stacks vertically and the
  arrows point down. The part view (`entities/run/part-view`) draws
  outlines and holes from the STEP geometry in the semantic text and accent colours.
- **Motion per element:** the behavior of shared elements is fixed in [frontend/AGENTS.md](AGENTS.md)
  §5; values live in `src/shared/styles/tokens/motion.css` and `keyframes.css`. Record here only
  what this product adds or changes.

### Interaction timelines

Record page navigation, theme, language, overlays, feedback and the product's main interaction
for the supported surfaces. Include opening and closing, reverse navigation and first paint.
State when the URL, focus, selection or preference changes and what survives an interruption.
Link each decision to a working action in the catalog. The engineering workflow and its
examples are in [motion-spec](../skills/motion-spec/SKILL.md).

| Action, input and design status | Surface and start → end | Timing, easing and phase order | State, interruption and reduced motion | Catalog action / test |
| --- | --- | --- | --- | --- |
| Open an operation, pointer or keyboard, implemented | Detail panel content swap | `--dur-base`, `--ease-out` through `Swap` | Selection in URL; instant with reduced motion | `/runs/:id` |
| Select a station, pointer or keyboard, implemented | Pad outline, ribbon up to the station and machined faces, neutral → accent | `--dur-panel`, ease-out, uniforms tweened in one frame loop | Station in URL query `st`; a new pick starts from the current value; instant with reduced motion | `/runs/:id` |
| First paint of the route map, implemented | Canvas opacity 0 → 1 once the scene is built | `--motion-fade-in` | Labels are positioned before the canvas shows; short fade with reduced motion | `/runs/:id` |
| Request the route briefing, pointer or keyboard, implemented | Pending button, then summary text | Button pending state; no entrance on the text | Stored on the server; the button keeps its width, an error offers retry | `/runs/:id` |
| Switch run tab, pointer or keyboard, implemented | Tabs indicator, transform | `useSlidingIndicator` | Tab in URL query; instant from keyboard | `/runs/:id` |

For a first review, the [working reference](../skills/motion-spec/starter.md) demonstrates
page entry at 200 ms (`--dur-base`), theme reveal at 260 ms (`--dur-panel`) and language
change at 160 ms (`--dur-fast`). Each uses `--ease-out`, with zero delay. All three apply
instantly with reduced motion. Replace the example with decisions for this product at kickoff.

## 6. Do's and Don'ts

### Do:

- Fill the width with panels and data; let one primary action lead each screen.
- Take every value from a token and every text from the dictionaries.
- Give every state a designed look: loading, empty, error, stale, offline.
- Check every screen per the done-check in the root `AGENTS.md` before calling it done; wider and
  intermediate widths belong to `frontend-audit`.

### Don't:

- Anything in [PRODUCT.md anti-references](PRODUCT.md#anti-references).
- Colour a machine or an operation without a text label or icon next to it.

## 7. Identity in use

The wordmark is the product name in the header. No custom mark yet.

## 8. The jury's working scenario

A process engineer receives NP-01 and decides whether the proposed route can go to the shop.

| Screen or domain object | Trigger and visible result | Evidence, units or source | Failure, retained context and recovery | Catalog example |
| --- | --- | --- | --- | --- |
| Start a run | Pick a part or upload three files, the agent graph fills step by step | Agent metrics and handoffs | Error with retry, files kept | `/` |
| Read the route | 3D line of stations; a station shows its operations, an operation shows its faces on the part and its source rows | A05, A06 rows, risk level per machine, STEP faces | Reload keeps the run id, station and operation; without WebGL2 the flat flow | `/runs/:id` |
| Ask for a briefing | Button, then a short explanation of the route and of each station | Model name and time under the text | 503 without a language model, with retry | `/runs/:id` |
| Change a condition | Switch a machine off and rerun | Diff of assignments and blocked operations | Parent run stays available | `/runs/:id/compare/:other` |

Tabs inside the run keep the URL query so a reload reopens the same tab.

## 9. Review and adoption

Open decision: accept revision r1 «strict» (catalog above). Until then r0 applies everywhere.

On acceptance r1 changes:

- tokens: steel and signal palette in `palette.css`; the semantic layer in both themes, plus
  `--border-frame` for document frames; radii 1, 2 and 3 px; `--line-main: 2px`; selection as a
  2 px inset line; `--shadow-raised` becomes a hairline ring, so only overlays keep a shadow;
  IBM Plex Sans and Mono replace Inter and JetBrains Mono, with `--font-stretch-label: 87.5%`
  and a denser scale (body 15 px, headings 17, 21 and up to 28 px);
- components: the run header becomes a title block of ruled cells; `Card` gets a header row
  under a rule; `DataTable` is ruled on every cell with condensed headers on the sunken tone;
  `Stat` facts sit in ruled cells; `Switch` gets a rectangular track and square thumb;
  `StatusBadge` and tab counters become rectangular marks; fields get a unit cell;
- the route map needs no code change: its shaders read the semantic tokens;
- materials: brand assets regenerated with `npm run brand:assets`, README screenshots retaken.
