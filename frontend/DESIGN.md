# Design

Revision r2, accepted by the user on 5 December 2026: «use Next.js and shadcn, render everything
with Three.js and own GLSL shaders, make it minimal, leave space, the default shadcn black theme is
probably enough». It replaces r0 (starter) and the proposed r1 (strict, never applied).

## Direction

A dark, quiet workshop at night: near-black neutral surfaces from shadcn, light grey machines lit
like a studio, and one cool signal colour for what is selected or running. Screens carry little
text; the 3D scene explains the route and each entity, the DOM carries the facts on demand.

## Tokens (`src/app/globals.css`)

| Role | Token | Use |
| --- | --- | --- |
| Surfaces | `--background`, `--card`, `--popover`, `--muted`, `--accent` | shadcn neutral dark, slight cool tint |
| Text | `--foreground`, `--muted-foreground` | body and secondary text |
| Signal | `--signal`, `--signal-foreground`, `--ring` | selection, focus, live state, cut path |
| Status | `--success`, `--warning`, `--danger` | always with an icon and a word |
| Sparks | `--spark` | hot chips in the cutting scene only |
| Scene | `--scene-background`, `--scene-paint`, `--scene-graphite`, `--scene-steel`, `--scene-aluminum`, `--scene-rubber`, `--scene-grid` | read by `scenePalette()` into shader uniforms |

Type: Geist and Geist Mono (local `@fontsource-variable`), tabular figures. Radius `0.75rem`.

## 3D language

- Shaders: `surface` (studio lighting, fresnel, brushed metal, rotating tool flutes, dim and glow
  uniforms for focus), `glass` (enclosure panes), `grid` (fading floor with a signal pulse),
  `particles` (hot chips). All GLSL ES 3.00, colours in linear space, ACES-like tone map.
- Machines are procedural and kinematic: the mill moves table X, saddle Y and head Z; the lathe
  spins the chuck and feeds the turret; the drill indexes holes; the CMM bridge scans; the cart
  rolls. Kind comes from `cnc_type` (`CNC-F`, `CNC-F5`, `CNC-T`, `CNC-D`) and operations.
- Focus: the selected object glows with the signal rim, the rest dims toward the background.

## Motion

UI under 300 ms ease-out (`--ease-out-quint`), exits faster than entries. Scenes ease values
exponentially per frame. Reduced motion: `MotionConfig reducedMotion="user"`.
