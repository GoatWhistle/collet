# What each audit checks

The matrix is set in [SKILL.md](SKILL.md) step 2. The agent judges PNGs from `npm run shots`, the
phone audit, `npm run rules` and the source; it never drives or measures the browser by script
(root `AGENTS.md`). Whatever a PNG cannot show goes into the person's hand-check list, marked
**Person**, and its result is recorded when the person reports it.

## 1. Motion

- Enter and exit of every overlay, menu, popover, dialog, toast, disclosure; exit faster than entry.
- Content changes go through `Swap`, first load staggers collection items and nothing else, screen changes use View
  Transitions, skeleton to content has no jump.
- Only `transform`, `opacity`, `clip-path` and blur up to 2px move; nothing starts at `scale(0)`;
  no `ease-in`, no bounce; UI animations under 300ms; hover only behind the pointer media query;
  focus never animates; keyboard actions are instant.
- No double animation (parent and child both moving), no animation on cached data or colour change.
- The agent checks these rules in the source and with `review-animations`; `npm run rules` covers
  tokens, transitions and hover gating.
- **Person:** play each transition with reduced motion on and off; feedback must still be visible
  as a fade. Watch skeleton to content: any visible jump of content is a P1, a jump that moves the
  control under the pointer is a P0.

## 2. UX and scenarios

- The P0 scenario end to end: count clicks, note every place a user hesitates, every dead end.
- Every state of every list and panel: loading (skeleton, not text), empty (why and what next),
  error (key from `errors:*` plus retry), stale, offline.
- **Person:** keyboard Tab order, Esc closes and returns focus, arrows in menus and selects,
  visible ring, focus position after closing each dialog and after route changes.
- URLs: the current view (filters, selection, tab) survives reload and can be shared.
- Copy in ru and en: short, concrete, the same word for the same thing on every screen; no
  backend `message` shown to the user.

## 3. Visual system

- Colour roles from `DESIGN.md` hold everywhere: accent only for its meaning, status never by
  colour alone, no palette token used in a component (`npm run rules` reports it).
- Type: only scale tokens, one title style per level, tabular numbers where values align.
- Same element, same look and behaviour on every screen: buttons, cards, empty states, icons
  (one concept, one icon).
- One-off styles: a declaration that exists on one screen only is a candidate for a token or a
  component.
- Update `DESIGN.md` when a role or rule changed.

## 4. Air, rhythm, scaling

- Spacing comes from the scale; vertical rhythm is consistent inside cards and between sections.
- 1920 and 2560: panels fill the width, no empty side fields, no stretched lines of text.
- 375: no horizontal scroll, long words and numbers wrap or truncate with a tooltip, header and
  actions stay reachable; `phone-audit.mjs` reports no blocking findings.
- **Person:** browser zoom 200% and a 125% system font size at 375 and 1440; content reflows
  without loss or overlap.

## 5. Anti-AI-slop and polish

- Walk «A screen is not done if» in `frontend/AGENTS.md`, section 10, and the
  [numbered anti-references](../../frontend/PRODUCT.md#anti-references), one line at a time.
  For each visible match record its reference number, the affected surface and the verified change.
- Microdetails: alignment to the grid, optical balance of icons and text, consistent corner radii,
  numbers formatted by locale, empty states with a real next step.
- Finish with `impeccable critique` and `impeccable polish` on the worst two screens.
