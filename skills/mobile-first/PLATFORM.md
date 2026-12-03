# Phone platform rules

Browser facts a phone layout depends on. Versions come from MDN browser-compat-data (2026-11);
entries marked *field rule* are our observation without a primary source.

## Viewport

- `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`. Never
  `maximum-scale`, `minimum-scale` or `user-scalable=no`: zoom is an accessibility requirement.
  <https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/meta/name/viewport>
- With `viewport-fit=cover` every fixed bar pads itself with the safe area and a floor:
  `padding-inline: max(var(--space-12), env(safe-area-inset-left))`,
  `padding-bottom: max(var(--space-12), env(safe-area-inset-bottom))`.
  <https://webkit.org/blog/7929/designing-websites-for-iphone-x/>
- Chrome Android 135+ draws edge to edge and `safe-area-inset-bottom` changes while the bottom chin
  retracts; put it on `bottom`, not on padding that relayouts.
  <https://developer.chrome.com/docs/css-ui/edge-to-edge>

## Height units

| Unit | Meaning | Use for |
| --- | --- | --- |
| `svh` | browser UI expanded, smallest height | layout boxes that must fit without scroll |
| `lvh` | browser UI retracted | backgrounds behind retracting bars |
| `dvh` | switches between the two, throttled | a full-height app shell that tracks the UI |
| `vh` | equals `lvh` on phones | never for phone layout |

`100vh` on a phone hides the bottom of the screen under the browser bar; the audit flags every
`100vh` rule. <https://web.dev/blog/viewport-units>

## On-screen keyboard

- Default in iOS Safari and Chrome Android 108+ is `interactive-widget=resizes-visual`: the keyboard
  shrinks only the visual viewport, and `vh`/`dvh` do not change. A composer pinned to the bottom ends
  up under the keyboard.
- Cheapest fix for chat-like screens: add `interactive-widget=resizes-content` to the viewport meta
  (Chrome Android 108, Firefox Android 133; iOS still in beta), so `dvh` shrinks with the keyboard.
- Precise fix: `window.visualViewport` `height`, `offsetTop` and its `resize`/`scroll` events keep a
  bar above the keyboard; update a CSS variable once per frame, not layout per event.
  <https://developer.chrome.com/blog/viewport-resize-behavior/>,
  <https://developer.mozilla.org/en-US/docs/Web/API/VisualViewport>
- The focused field stays visible: `scroll-padding-bottom` equal to the composer height.

## Input

- *Field rule:* iOS Safari zooms into a focused field whose font is under 16px. Inputs, selects and
  textareas on phones are at least `1rem`; zoom blocking is not a fix.
- The right keyboard comes from attributes: `type` (`email`, `tel`, `url`, `search`), `inputmode`
  (`numeric`, `decimal`, `search`), `enterkeyhint` (`send` in a chat, `search`, `next`, `done`) and
  `autocomplete` (`email`, `tel`, `one-time-code`, `new-password`). Paste is never blocked.
  <https://web.dev/articles/sign-up-form-best-practices>

## Touch targets

| Source | Minimum | Comfortable |
| --- | --- | --- |
| WCAG 2.2 SC 2.5.8 (AA) | 24×24 CSS px or 24px spacing | — |
| WCAG SC 2.5.5 (AAA) | — | 44×44 CSS px |
| Apple HIG | 28×28pt | 44×44pt |
| Material 3 | — | 48×48dp, 8dp apart |

Our rule: 44px hit area, no exceptions (`frontend/AGENTS.md` §8); `phone-audit.mjs` blocks anything
smaller. Grow the hit area with padding or a
pseudo-element, not the visible icon; keep the desktop icon size.
<https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html>,
<https://developer.apple.com/design/human-interface-guidelines/accessibility>,
<https://m3.material.io/foundations/designing/structure>

## Pointer and hover

- `(hover: hover) and (pointer: fine)` gates every hover fill, reveal and tooltip; `(hover: none)`
  gets `:active` feedback instead. `(pointer: coarse)` may enlarge targets.
- Avoid `any-hover`/`any-pointer` for layout decisions: a phone with a paired mouse is still a phone.
  <https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/hover>

## Gestures

- `touch-action` on the canvas or map root, scoped tightly: `none` for a full canvas, `pan-y` for a
  horizontal swiper, `manipulation` on controls to drop double-tap zoom. It is read at gesture start;
  handle `pointercancel` when the browser takes over a pan.
  <https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/touch-action>
- `touchstart`, `touchmove` and `wheel` on `window`, `document` and `body` are passive; a
  `preventDefault()` there does nothing. Attach `{ passive: false }` to the one element that needs it.
- Custom gestures never conflict with system edge gestures and never are the only path: every drag
  has a single-pointer alternative (WCAG 2.5.7).
  <https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html>

## Layout

- Material 3 width classes: compact under 600dp, medium 600–839, expanded 840–1199, large 1200+.
  Our tokens map to them: below `48rem` is the phone, `48–64rem` a tablet portrait, `64rem+` desktop.
  <https://m3.material.io/foundations/layout/applying-layout>
- A phone in landscape is wide but short (under 480dp high): test height queries, keep sheets
  scrollable and the primary action visible at 844×390.
- Page layout uses media queries; components that live in panels and sheets use container queries
  (`container-type: inline-size`, `cqi`). Repeated items use intrinsic grids
  (`repeat(auto-fill, minmax(…, 1fr))`). <https://web.dev/learn/design/macro-layouts>
- Navigation bar holds 3–5 destinations and only navigation, never actions; one FAB per screen for
  the primary action; at most one toolbar on a phone, the rest in an overflow menu.
  <https://m3.material.io/components/navigation-bar/guidelines>,
  <https://developer.apple.com/design/human-interface-guidelines/tab-bars>,
  <https://m3.material.io/components/toolbars/guidelines>
- Content is not hidden because it does not fit; it moves to a sheet, a disclosure or the next screen.

## Typography

- Body text at least `1rem`; secondary text not under 12px (the audit flags it). Prose width is
  `--prose-measure` (`frontend/AGENTS.md` §7), unitless line height near 1.5.
  <https://web.dev/learn/design/typography>
- Fluid type uses `clamp()` with `rem` bounds, never `vw` alone: `vw` text ignores the user's zoom.
- Figures that update use `tabular-nums`.

## Accessibility

- Reflow at 320 CSS px with no two-dimensional scroll (WCAG 1.4.10). Maps, diagrams and data tables
  are exempt, but their toolbars and surrounding controls reflow; a table scrolls inside its own
  container marked `data-scroll-x`. <https://www.w3.org/WAI/WCAG22/Understanding/reflow.html>
- Orientation is never locked (WCAG 1.3.4).
- Sticky headers, bottom bars and non-modal sheets never fully hide the focused element (WCAG
  2.4.11): `scroll-padding-top`/`-bottom` equal to their height.
  <https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html>
- A modal sheet or drawer is a modal dialog: `showModal()` or the system `Dialog` gives the top layer,
  `inert` page and focus trap; focus moves in on open, Escape and back close it, focus returns to the
  opener, a visible close button exists. A standard sheet next to the page is not modal and gets
  no `aria-modal`. <https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/>
- Scroll inside a sheet uses `overscroll-behavior: contain`; Safari ignores it on containers that do
  not overflow, so lock the page scroll while a modal layer is open.

## Performance

- INP at most 200ms at p75 on mobile; split long tasks over 50ms with `scheduler.yield()` and a
  `setTimeout` fallback (Safari has no `scheduler`). <https://web.dev/articles/inp>
- CLS at most 0.1: images and canvases reserve space with `width`/`height` or `aspect-ratio`; sheets
  overlay instead of pushing content. <https://web.dev/articles/optimize-cls>
- Images use `srcset` + `sizes`; `loading="lazy"` only below the fold; `fetchpriority="high"` only
  on the LCP image.
- Check heavy screens with DevTools CPU throttling 4× (mid-tier phone) and 6× (low-end).

## Testing

| Check | Where | Catches |
| --- | --- | --- |
| `phone-audit.mjs` | Playwright, `isMobile` + `hasTouch` + DPR 2 | overflow, small targets, tiny text, input zoom, ungated hover, `100vh` |
| Widths | phone-audit devices 360, 390, 430, landscape 844×390; done-check 375 via `npm run shots` | reflow and density |
| Reduced motion, dark theme | the person, by hand; `npm run shots -- --themes light,dark` for theme | motion and theme parity |
| Real phone | iOS Safari and Chrome Android | keyboard, input zoom, retracting bars, safe areas, gestures, real CPU |

Emulation cannot show the real keyboard, `visualViewport` changes, iOS input zoom, retracting
toolbars, touch latency and phone GPU; the report names these as untested until checked on a device.
<https://developer.chrome.com/docs/devtools/device-mode>, <https://playwright.dev/docs/emulation>
