# Design

Revision r3, requested by the user on 5 December 2026: «из дефолтного дизайна shadcn сделать
максимально красивую и проработанную дизайн систему». It replaces r2 (default shadcn dark theme).
The stack stays Next.js, shadcn/ui primitives, Three.js scenes with own GLSL shaders.

## Direction

A precision instrument at night: machined graphite surfaces, hairline edges with a lit top bevel,
one coolant-cyan signal for what is selected or live, amber sparks only where metal is cut. Screens
carry little text; the 3D scene explains the route and each entity, the DOM carries the facts on
demand. Dark only.

## Tokens (`src/app/styles/tokens.css`, mapped to Tailwind in `src/app/globals.css`)

| Role | Tokens | Tailwind classes |
| --- | --- | --- |
| Surface ladder | `--sunken`, `--canvas`, `--surface-1` to `--surface-4`, `--overlay` | `bg-sunken`, `bg-canvas`, `bg-surface-1..4`, `bg-overlay` |
| Lines | `--line`, `--line-strong`, `--line-loud` | `border-line`, `border-line-strong`, `border-line-loud` |
| Edge light | `--bevel`, `--bevel-strong`, `--groove` | `inset-shadow-bevel`, `inset-shadow-bevel-strong`, `inset-shadow-groove` |
| Text | `--ink`, `--ink-muted`, `--ink-subtle` | `text-foreground`, `text-muted-foreground`, `text-subtle-foreground` |
| Signal | `--signal`, `--signal-strong`, `--signal-deep`, `--signal-foreground`, `--signal-soft`, `--signal-line` | `bg-signal`, `text-signal`, `border-signal/50` |
| Status | `--success`, `--warning`, `--danger` | always with an icon and a word |
| Sparks | `--spark` | hot chips in the cutting scene only |
| Elevation | `--elevation-1..3`, `--glow-signal` | `shadow-e1`, `shadow-e2`, `shadow-e3`, `shadow-glow` |
| Radius | `--radius` 10 px: controls `rounded-md` 8 px, tiles `rounded-lg` 10 px, panels `rounded-xl` 14 px, chips `rounded-xs`/`rounded-sm` | |
| Motion | `--duration-instant` 90 ms, `--duration-fast` 140 ms, `--duration-base` 220 ms, `--duration-slow` 360 ms; `--ease-out-quint`, `--ease-out-expo`, `--ease-in-quad`, `--ease-in-out-cubic` | `duration-(--duration-fast)`, `ease-out-quint` |
| Layout | `--header-height` 3.5 rem | `h-(--header-height)` |
| Scene | `--scene-background`, `--scene-paint`, `--scene-graphite`, `--scene-steel`, `--scene-aluminum`, `--scene-rubber`, `--scene-grid` | read by `scenePalette()` into shader uniforms |

The shadcn names (`--background`, `--card`, `--popover`, `--primary`, `--secondary`, `--muted`,
`--accent`, `--border`, `--input`, `--ring`) alias the ladder, so vendored primitives follow it.
`--primary` is the signal: the main action is the only filled control on a screen.

## Type

Headings: Geologica Variable (`font-heading`, weights 500 to 600, tight tracking). Body: Geist
Variable. Data and labels: Geist Mono Variable. All local `@fontsource-variable`, tabular figures.

| Utility | Use |
| --- | --- |
| `text-display` | landing title, fluid 32 to 52 px |
| `text-headline` | page and step titles, fluid 24 to 32 px |
| `text-title`, `text-subtitle` | section and panel titles, 18 and 15 px |
| `eyebrow` | 11 px mono uppercase label over a fact, a table head, a section |
| `text-data` | identifiers and measured values in mono with slashed zero |

## Surfaces (`src/app/styles/utilities.css`)

| Utility | Look | Use |
| --- | --- | --- |
| `panel` | surface-1, hairline, top bevel, elevation 2 | cards, opened rows |
| `panel-raised` | surface-2, stronger bevel, elevation 3 | dialogs, menus, popovers |
| `panel-glass` | translucent surface with blur | panels floating over a scene |
| `well` | sunken with an inner groove | inputs, selects, stat cells, tracks |
| `anodized` | surface-3 with a vertical sheen | secondary buttons, segmented thumb |
| `signal-fill` | cyan gradient with inner highlight and glow | primary button |
| `selected-signal` | signal edge, tint and glow | the selected tile |
| `status-dot` | dot with a halo in the current colour | compact status |
| `mask-fade-y`, `mask-fade-x` | edge fade, `--fade` sets its length | scrolling lists |

Single-property Tailwind classes override these utilities, so a state class such as
`bg-signal/5 border-signal` wins over `panel`.

## Motifs (`src/app/styles/motifs.css`)

- Page backdrop: a 24 px blueprint dot grid with a 120 px line grid, faded from the top, plus fine
  noise. It lives on `body::before` and `body::after`; `blueprint` puts the same grid on a block.
- `registration`: four corner marks inside a block (`--registration-inset`, `--registration-size`,
  `--registration-color`), used on the hero scene and scene frames.
- `dimension`: a hairline with end ticks, used next to an eyebrow as a section divider.
- `ruler-x`: a tick ruler along the bottom of a scene.
- `hairline-signal`: a fading signal line.
- Thin scrollbars in `--line-strong`; selection in signal at 32 %; focus is a 2 px signal outline
  with a 2 px offset.

## Components (`src/components/ui`)

Buttons: `default` is `signal-fill`, `secondary` is `anodized`, `outline` is a bevelled surface,
`ghost` is text until hover; sizes `lg` and `icon-lg` are 44 px on phones. Inputs, textarea, select
and input group are wells that light a signal edge on focus. Tabs, toggle and switch sit in a
groove with a raised thumb. Badges are square chips: signal, anodized, outline, destructive.
Dialog, alert dialog, sheet, menu and tooltip are raised panels over a blurred `--overlay`.
Skeletons shimmer (`animate-shimmer`); progress and slider tracks are grooves with a signal fill.

## Layout

The header is exactly `--header-height`. The home page fits the viewport from `lg` up: the scene
fills the left column, the right column holds the main action and the run history, and only the
history list scrolls, with faded edges.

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
