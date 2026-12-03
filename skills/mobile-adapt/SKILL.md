---
name: mobile-adapt
description: "Use when an existing desktop screen must work on phones, or a phone view looks broken, cluttered or off the design system."
---

# Mobile adapt

Bring a desktop-first screen to the phone without losing features and without a second design
language. The phone answer for each element comes from
[`skills/mobile-first/PATTERNS.md`](../mobile-first/PATTERNS.md); platform rules from
[`PLATFORM.md`](../mobile-first/PLATFORM.md); motion from [`MOTION.md`](../mobile-first/MOTION.md);
known defects from [PITFALLS.md](PITFALLS.md). The audit script is
[`phone-audit.mjs`](phone-audit.mjs).

When changing the audit tool itself, run `node --test skills/mobile-adapt/phone-audit.test.mjs`
from the repository root. The regression exercises a healthy page, overflow, a locked viewport,
a missing route and an unknown device.

## Steps

1. **Baseline.** Start the app and run, from `frontend/`:
   `node ../skills/mobile-adapt/phone-audit.mjs --routes root,<route> --ready "main h1" --out screenshots/phone-before`.
   Use `--base` for another stand and a meaningful ready selector for the route. Check the HTTP
   status, requested device width and actual layout width recorded for each capture.
   It emulates phones (360×640, 390×844, 430×932, landscape) with touch and no hover, saves
   screenshots and `report.json`, and lists horizontal overflow, targets under 24/44px, text under
   12px, inputs under 16px, `:hover` rules outside `(hover: hover)` and `100vh` rules.
   Done when: the before screenshots and report exist and every route of the screen is covered.

2. **Inventory.** List every control and panel of the desktop screen, including its menus,
   dialogs and hover states read from the source and the 1440 captures, next to what the phone
   shows now, in the reply.
   Done when: every desktop function appears in the list with its phone location or "missing".

3. **Map.** Give each item its phone pattern from PATTERNS.md and decide what to drop from the phone
   *layout* (long copy, duplicated overlays), never from its *functions*.
   Done when: no item is "missing" and the map reads as one phone screen with one primary action.

4. **Rebuild in the system.** Change shared components and tokens, not one screen's CSS. Remove
   off-system styles from mobile files: radius values, shadows, hex colours, pill shapes and grey
   borders that the desktop does not use. Keep the desktop icons and labels.
   Done when: `rg -n "border-radius|box-shadow|#[0-9a-fA-F]{3,8}" <mobile css>` shows only token
   references or justified notation, and the desktop at 1440 is unchanged.

5. **Motion parity.** Every overlay of the screen gets enter and exit per MOTION.md, including
   elements that used to unmount instantly.
   Done when: each overlay uses the paired enter and exit motion in code, and the person's hand
   check lists opening and closing each one at 390×844.

6. **Pitfalls pass.** Walk every entry of [PITFALLS.md](PITFALLS.md) against the screen.
   Done when: each entry is checked as clear or fixed.

7. **Verify.** Re-run the same audit into `screenshots/phone-after`, inspect the before and after
   pairs and run `npm run verify` in the template frontend. Do not drive the page with scripts.
   Hand the person a check list: the behavior that broke, the critical tap in both phone engines
   and the overlays from step 5, on a real phone where possible.
   Done when: the audit prints `no blocking findings`, the checks pass, and the report lists the
   person's checks as done or untested and what still needs a real device.
