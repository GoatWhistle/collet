---
name: mobile-first
description: "Use when designing or building a screen, layout or component: decide the phone layout first, then widen it."
---

# Mobile first

The phone is the first layout, not a shrunken desktop. A screen starts as a 375px-wide portrait frame
with one primary task and one primary action; wider screens add panels around the same content.
Every desktop function has a phone place, so adapting later costs nothing.

References, read when the step names them:

- [PATTERNS.md](PATTERNS.md): the phone answer for each desktop element.
- [PLATFORM.md](PLATFORM.md): viewport, units, keyboard, safe areas, touch, input and testing rules.
- [MOTION.md](MOTION.md): sheets, menus and drawers on a phone, enter and exit.
- [`skills/mobile-adapt/PITFALLS.md`](../mobile-adapt/PITFALLS.md): defects we already shipped once.

## Steps

1. **Phone frame.** For the screen, write the primary task, the primary action, the thumb zone
   (bottom third) and what fills a 375px-wide portrait screen. Map every element of the planned desktop
   screen through [PATTERNS.md](PATTERNS.md) to its phone pattern.
   Done when: every element of the planned screen has a phone pattern and no function is marked
   "desktop only".

2. **Build from 360 up.** 360 is the narrowest phone-audit device; 375 is the done-check frame
   from the root `AGENTS.md`. Base CSS is the phone layout; wider layouts are added with `min-width`
   breakpoints from the token set (`30/48/64/75/90/120rem`) and container queries for components
   that live in panels of different widths. Follow [PLATFORM.md](PLATFORM.md): `dvh` units, safe-area
   padding on fixed bars, 44px targets, 16px inputs, hover only behind `(hover: hover)`.
   Done when: the screen works at 360×640 with no horizontal scroll, every control reachable by
   thumb, and the desktop layout at 1440 is built from the same components.

3. **Motion.** Every sheet, menu, drawer, toast and popover enters and leaves through the system
   motion tokens as in [MOTION.md](MOTION.md); closing waits for the exit animation.
   Done when: opening and closing each overlay on a phone shows motion both ways, and reduced motion
   keeps the state change visible.

4. **Check.** From `frontend/`, with the app running:
   `node ../skills/mobile-adapt/phone-audit.mjs --routes root,<route> --ready "main h1"`
   (captures land in the ignored `frontend/screenshots/phone`). Look at every screenshot and
   compare it with the phone map and [PITFALLS.md](../mobile-adapt/PITFALLS.md). Do not drive
   the page with scripts. Hand the person a touch check list: reach the primary action at the
   smallest width, rotate mid-task and keep the same selection, input and result, and every
   gesture (swipe, long press, drag) with its tap alternative, on a real phone where possible.
   Done when: the audit prints `no blocking findings` (targets under 44px block), tiny-text
   warnings are fixed or justified in the report, the screenshots match the phone map, and the report lists the
   person's touch checks as done or untested.
