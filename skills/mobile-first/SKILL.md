---
name: mobile-first
description: "Use when designing or building a screen, layout or component: decide the phone layout first, then widen it."
---

# Mobile first

The phone is the first layout, not a shrunken desktop. A screen starts as a 390×844 portrait frame
with one primary task and one primary action; wider screens add panels around the same content.
Every desktop function has a phone place, so adapting later costs nothing.

References, read when the step names them:

- [PATTERNS.md](PATTERNS.md): the phone answer for each desktop element.
- [PLATFORM.md](PLATFORM.md): viewport, units, keyboard, safe areas, touch, input and testing rules.
- [MOTION.md](MOTION.md): sheets, menus and drawers on a phone, enter and exit.
- [`skills/mobile-adapt/PITFALLS.md`](../mobile-adapt/PITFALLS.md): defects we already shipped once.

## Steps

1. **Phone frame.** For the screen, write the primary task, the primary action, the thumb zone
   (bottom third) and what fills a 390×844 portrait screen. Map every element of the planned desktop
   screen through [PATTERNS.md](PATTERNS.md) to its phone pattern.
   Done when: the screen spec (`work/screens/<screen>.md`) has a phone map where every element has a
   phone pattern and no function is marked "desktop only".

2. **Build from 360 up.** Base CSS is the phone layout; wider layouts are added with `min-width`
   breakpoints from the token set (`30/48/64/75/90/120rem`) and container queries for components
   that live in panels of different widths. Follow [PLATFORM.md](PLATFORM.md): `dvh` units, safe-area
   padding on fixed bars, 44px targets, 16px inputs, hover only behind `(hover: hover)`.
   Done when: the screen works at 360×640 with no horizontal scroll, every control reachable by
   thumb, and the desktop layout at 1440 is built from the same components.

3. **Motion.** Every sheet, menu, drawer, toast and popover enters and leaves through the system
   motion tokens as in [MOTION.md](MOTION.md); closing waits for the exit animation.
   Done when: opening and closing each overlay on a phone shows motion both ways, and reduced motion
   keeps the state change visible.

4. **Check.** Write the touch journey with [frontend-e2e](../frontend-e2e/SKILL.md). Assert the
   primary action is reachable at the smallest supported width, then rotate mid-task and verify
   the same selection, input and result. Use an actual touch activation in each orientation.
   From `frontend/`, with the app running:
   `node ../skills/mobile-adapt/phone-audit.mjs --routes root,<route> --ready "main h1" --out ../work/audits/phone`.
   Look at every screenshot; walk [PITFALLS.md](../mobile-adapt/PITFALLS.md) for the screen.
   Gestures (swipe, long press, drag) are confirmed on a real phone or named as untested.
   Done when: the audit prints `no blocking findings`, small-target and tiny-text warnings are fixed
   or justified in the spec, and the screenshots match the phone map.
