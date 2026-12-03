# Motion on a phone

The desktop motion rules in `frontend/AGENTS.md` (section 5) still hold: tokens only, transform and
opacity, exit faster than enter, reduced motion softens instead of removing. This file adds what is
specific to phones: sheets, drawers, gestures, the back gesture and the keyboard.

## Every overlay animates both ways

List the overlays of the screen and check each one opens and closes with motion:

| Overlay | Enter | Exit | Origin |
| --- | --- | --- | --- |
| Bottom sheet (chat, tools, details) | slide up, `--dur-panel`, `--ease-drawer` | slide down, `--dur-base` | bottom edge |
| Side drawer (history, navigation) | slide from the edge, `--dur-slow`, `--ease-drawer` | slide back, `--dur-base` | the edge it lives on |
| Backdrop / scrim | fade in, `--dur-base` | fade out, `--dur-fast-exit` | none |
| Menu from a button (⋮, row menu) | fade + 4px drop + scale 0.95→1, `--dur-fast` | fade + lift, `--dur-fast-exit` | the trigger corner |
| Element toolbar on a canvas | scale 0.95→1 from the element side, `--dur-fast` | reverse, `--dur-fast-exit` | the selected element |
| Inline form or notice (rename, undo) | rise from below, `--dur-base` | fade, `--dur-fast-exit` | bottom |
| Toast | enter from the bottom above the navigation bar | leave faster | bottom |
| Full-screen dialog | rise and fade, `--dur-panel` | fade, `--dur-base` | bottom |

Closing keeps the element mounted until the exit ends: `usePresence(open, exitToken)` returns
`mounted` and `state`, and `useLatched(value, open)` keeps the last content while it closes; render
while `mounted` and style
`[data-state='closed']` with the exit keyframe and `pointer-events: none`. `<details>` and plain
conditional rendering cannot animate their close; replace them.

## Gestures

- A sheet follows the finger while dragged (`transition: none` during the drag), then snaps to the
  nearest snap point with the drawer curve. A fast downward flick closes it regardless of distance.
- Swiping from the left edge opens the drawer; swiping it back closes it. A horizontal swipe on a
  list row reveals its destructive action only past a threshold and returns otherwise.
- A gesture that starts on the canvas belongs to the canvas: mark draggable controls with
  `touch-action` that matches their axis so the page does not scroll instead.
- Every gesture has a visible button alternative (close, menu, delete).

## Back gesture and history

An open drawer, sheet at full height, full-screen dialog or menu pushes a history entry; the system
back gesture closes it instead of leaving the screen. Closing by a button consumes that entry so
the next back goes where the user expects.

## Layering

- Sheets sit above the work surface and below dialogs; one z-index scale in tokens.
- An element animated with `animation-fill-mode: both` forms its own stacking context; a popup inside
  a list row must lift that row (`:has(.popup) { position: relative; z-index: 2 }`) or later rows
  paint over it.
- Scroll inside sheets and drawers uses `overscroll-behavior: contain`; the page behind does not
  scroll while a modal layer is open.

## Keyboard

When the on-screen keyboard opens, the focused field and its submit button stay visible: size the
layout with `dvh`, keep the composer sticky to the bottom of the visible viewport, and do not animate
layout in response to every keyboard resize event.

## Reduced motion

With `prefers-reduced-motion: reduce` the tokens compress every `--dur-*` to 1ms and neutralise shifts;
sheets and drawers carry `data-motion="fade"` so they still appear and disappear with the short
`--reduced-fade` / `--reduced-fade-exit`. The open and closed states stay distinguishable without
movement.

## Platform guidance behind these rules

- Material 3: a sheet enters with an emphasized decelerate curve and leaves with an accelerate one,
  exits are shorter than entrances, duration grows with the moving area. A modal sheet opens at most
  at half height and can be pulled to full height; its drag handle also works on tap and tapping the
  scrim closes it. <https://m3.material.io/components/bottom-sheets/guidelines>,
  <https://m3.material.io/styles/motion/easing-and-duration/applying-easing-and-duration>
- Apple HIG: motion is brief and follows the gesture, so a sheet dismisses the way it opened; one
  sheet at a time; long or multi-step tasks use a full-screen modal.
  <https://developer.apple.com/design/human-interface-guidelines/sheets>
- WCAG 2.5.7: every drag has a single-pointer alternative.
  <https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html>
- Popover and dialog exits through CSS: exit state on the base rule, entry state in `@starting-style`,
  `display` and `overlay` transitioned with `allow-discrete`; `overlay` is Chromium-only and goes in
  `@supports`; Firefox does not transition `display` yet. Components that React unmounts keep the
  presence hook. <https://developer.chrome.com/blog/entry-exit-animations>
