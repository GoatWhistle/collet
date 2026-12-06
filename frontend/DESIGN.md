# Design

Revision r4, 5 December 2026. It keeps r3 («из дефолтного дизайна shadcn сделать максимально
красивую и проработанную дизайн систему») and applies the user's review of it: «кучу насраного не
нужного надписей», «очень слопа много», the glowing primary button, raw backend codes in cards,
«также надо добавить тему светлую . голубой цыет как цвет т1 оставляем . а тему надо вторую
добавлять», «болшую часть трид деталей надо оставлять», «меньше слов надо . но без слопа». The
product is called Collet. The stack stays Next.js, shadcn/ui primitives, Three.js scenes with own
GLSL shaders.

## Direction

A precision instrument at night: machined graphite surfaces, hairline edges with a lit top bevel,
one coolant-cyan signal for what is selected or live, amber sparks only where metal is cut. Screens
carry little text; the 3D scene explains the route and each entity, the DOM carries the facts on
demand. Two themes, light and dark; T1 cyan is the only accent in both.

Rules from the r4 review:

- Fewer words. A line stays only if it changes what the engineer does. Show a short coloured note
  where something needs attention; say nothing when all is well. Do not repeat a tab name as a
  heading, do not add counts or captions.
- No backend code on screen. Reason, check and decision codes are translated by
  `useReasonText()` and `checkText()` in `src/lib/i18n/`; norms use the locale decimal mark and
  units through `readableMeasure()`.
- No decoration without meaning: no glow, gradients on buttons, backdrop grids, corner marks,
  rulers or uppercase labels. Codes (M02, T01, RQ-25) are plain text at the size of the text
  around them, with no chip background.
- Operations are named by their route card number (010, 020); OP codes from the backend are
  replaced with numbers in decisions and blocked notes.
- Minimum text size 14 px (`text-xs` is redefined to 14 px); body 16 px.

## Tokens (`src/app/styles/tokens.css`, mapped to Tailwind in `src/app/globals.css`)

| Role | Tokens | Tailwind classes |
| --- | --- | --- |
| Surface ladder | `--sunken`, `--canvas`, `--surface-1` to `--surface-4`, `--overlay` | `bg-sunken`, `bg-canvas`, `bg-surface-1..4`, `bg-overlay` |
| Lines | `--line`, `--line-strong`, `--line-loud` | `border-line`, `border-line-strong`, `border-line-loud` |
| Edge light | `--bevel`, `--bevel-strong`, `--groove` | `inset-shadow-bevel`, `inset-shadow-bevel-strong`, `inset-shadow-groove` |
| Text | `--ink`, `--ink-muted`, `--ink-subtle` | `text-foreground`, `text-muted-foreground`, `text-subtle-foreground` |
| Signal | `--signal`, `--signal-strong`, `--signal-deep`, `--signal-foreground`, `--signal-soft`, `--signal-line` | `bg-signal`, `border-signal/50` for fills and edges |
| Signal ink | `--signal-ink`: the signal in dark, a darker cyan in light for contrast | `text-signal-ink`, `stroke-signal-ink` for text, icons and chart lines |
| Status | `--success`, `--warning`, `--danger` | always with an icon and a word |
| Sparks | `--spark` | hot chips in the cutting scene only |
| Elevation | `--elevation-1..3`, `--glow-signal` (a 1 px signal ring, no blur) | `shadow-e1`, `shadow-e2`, `shadow-e3`, `shadow-glow` |
| Radius | `--radius` 10 px: controls `rounded-md` 8 px, tiles `rounded-lg` 10 px, panels `rounded-xl` 14 px, chips `rounded-xs`/`rounded-sm` | |
| Motion | `--duration-instant` 90 ms, `--duration-fast` 140 ms, `--duration-base` 220 ms, `--duration-slow` 360 ms; `--ease-out-quint`, `--ease-out-expo`, `--ease-in-quad`, `--ease-in-out-cubic` | `duration-(--duration-fast)`, `ease-out-quint` |
| Layout | `--header-height` 3.5 rem | `h-(--header-height)` |
| Scene | `--scene-background`, `--scene-paint`, `--scene-graphite`, `--scene-steel`, `--scene-aluminum`, `--scene-rubber`, `--scene-grid` | read by `scenePalette()` into shader uniforms |

The shadcn names (`--background`, `--card`, `--popover`, `--primary`, `--secondary`, `--muted`,
`--accent`, `--border`, `--input`, `--ring`) alias the ladder, so vendored primitives follow it.
`--primary` is the signal: the main action is the only filled control on a screen.

## Type

One family: Geist Variable (`@fontsource-variable/geist`) for headings, text, codes and numbers;
`font-heading` and `font-mono` point to it. Weights 400 for text, 500 for titles and names, 600 for
page titles only. Figures are tabular everywhere.

| Utility | Use |
| --- | --- |
| `text-display` | landing title, fluid 32 to 44 px |
| `text-headline` | page titles and the big risk figure, fluid 28 to 36 px |
| `text-title` | operation, panel and dialog titles, 20 px |
| `text-subtitle` | small section titles, 16 px medium |
| `eyebrow` | 14 px muted line; prefer no label at all |
| `text-data` | tabular figures |

## Surfaces (`src/app/styles/utilities.css`)

| Utility | Look | Use |
| --- | --- | --- |
| `panel` | surface-1, hairline, top bevel, elevation 2 | cards, opened rows |
| `panel-raised` | surface-2, stronger bevel, elevation 3 | dialogs, menus, popovers |
| `panel-glass` | translucent surface with blur | panels floating over a scene |
| `well` | sunken with an inner groove | inputs, selects, stat cells, tracks |
| `anodized` | surface-3 with a vertical sheen | secondary buttons, segmented thumb |
| `signal-fill` | flat cyan with dark text | primary button |
| `selected-signal` | signal edge and tint | the selected tile |
| `status-dot` | dot with a halo in the current colour | compact status |
| `mask-fade-y`, `mask-fade-x` | edge fade, `--fade` sets its length | scrolling lists |

Single-property Tailwind classes override these utilities, so a state class such as
`bg-signal/5 border-signal` wins over `panel`.

## Motifs (`src/app/styles/motifs.css`)

Only the `shimmer` and `pulse-signal` keyframes remain. Thin scrollbars in `--line-strong`;
selection in signal at 32 %; focus is a 2 px signal outline with a 2 px offset.

## Themes

`:root` holds the light theme, `.dark` on `<html>` the dark one. An inline script in
`src/app/layout.tsx` applies the stored choice (`localStorage` key `theme`) or the system
preference before the first paint; `ThemeSwitch` in the header toggles it. 3D scenes read
`--scene-*` through `scenePalette()`, which caches per theme, and `SceneCanvas` remounts on a theme
change so materials pick up the new palette. `npm run shots -- --themes light,dark` captures both.

Light theme rules: panels are flat surfaces with a hairline border, no gradients, bevels or
shadows except floating layers (`--elevation-3`). In 3D the post pass has no bloom, vignette or
colour fringe; dimmed parts and machines blend towards grey `--scene-haze` instead of the page
colour, contact shadows use `--scene-graphite` at a third of the dark strength, and the floor has no
gloss.

## Components (`src/components/ui`)

Buttons: `default` is `signal-fill`, `secondary` is `anodized`, `outline` is a bevelled surface,
`ghost` is text until hover. Under the `touch:` variant (`globals.css`: narrower than 48rem or a
coarse pointer, so a phone in landscape counts too) controls get a minimum of 44 px: buttons other
than `xs` and `icon-xs`, inputs, select, tabs, toggles and menu items; the switch widens its hit
area instead. Below 40rem a dialog becomes a bottom sheet that rises from the bottom edge; the
delete confirmation stays a centred alert. Inputs, textarea, select
and input group are wells that light a signal edge on focus. Tabs, toggle and switch sit in a
groove with a raised thumb. Badges are square chips: signal, anodized, outline, destructive.
Dialog, alert dialog, sheet, menu and tooltip are raised panels over a blurred `--overlay`.
Skeletons shimmer (`animate-shimmer`); progress and slider tracks are grooves with a signal fill.

## Layout

The header is exactly `--header-height`. The home page fits the viewport from `lg` up: the scene
fills the left column, the right column holds the main action and the run history, and only the
history list scrolls, with faded edges.

Phones keep every desktop function and change only the arrangement. The run page is one screen at
every width: on a phone the 3D scene sits on top and the route list scrolls below it; the operation
card or machine forecast rises from the bottom over the list, never over the scene, and closes with
its button or by dragging its header down. On the tool page below `lg`, a tap on a tile opens the
tool's 3D preview in a bottom sheet; from `lg` up the preview is docked on the right. Tab rows that
do not fit scroll sideways.

## 3D language

- Lighting (`shaders/lighting.ts`): GGX specular with Fresnel, an analytic studio of softboxes
  (overhead key, rim strip, signal kicker, fill), roughness-aware reflections, ACES-like finish.
  All GLSL ES 3.00, colours in linear space.
- Finishes are procedural, no image files: `surface` kinds (paint, cast, brushed, milled, ribs,
  slots, coat, knurl, rubber, scale), `glass`, the HMI `screen`, `grid` floor with contact shadows,
  `particles` (hot chips), `metal` for the part.
- `SceneCanvas post` adds the own post pipeline: MSAA half-float target, bloom, vignette, grain
  and a slight chromatic fringe. Shared gallery canvases stay without it.
- Machines are procedural and kinematic: the mill moves table X, saddle Y and head Z; the lathe
  spins the chuck and feeds the turret; the drill indexes holes; the CMM bridge scans; the cart
  rolls. Kind comes from `cnc_type` (`CNC-F`, `CNC-F5`, `CNC-T`, `CNC-D`) and operations.
- The part is an exact solid built from the STEP outlines and bores (`components/three/part`):
  horizontal sections are clipped per level, walls and caps are meshed with smooth bore normals.
  Each surface is raw stock (sawn, dark), machined (tool marks) or fresh (machined in the shown
  operation, signal glow).
- The route tab shows the part after every operation, from the blank (`task.blank_mm`) to the
  finished part, in rows. Base planes trim the stock sides, the overall-size element shapes the
  outline, pockets, steps and bores are removed when their element is machined, a drill smaller
  than the bore leaves the smaller hole, bottom features turn the part over. Operations that do
  not change the shape repeat the previous solid; deburring traces the edges.
- Focus: the selected part moves forward and glows, the rest dims toward the background; the
  operation panel opens at the right edge of the scene and the camera shifts so nothing overlaps.

## Motion

UI under 300 ms with `--ease-out-quint`, exits faster than entries; the active nav item, the
locale thumb and the run tab slide with a shared layout. Scenes ease values exponentially per
frame. Reduced motion: `MotionConfig reducedMotion="user"`; the skeleton shimmer stops.
