# Phone pitfalls seen in our products

Each entry: what the user sees, why it happens, the fix. Check every entry against the screen
before calling the phone view done.

## Styling

**Icons vanish on hover or after a tap.** The base button fills with `--fill` on hover through
`background-image`, and the text turns `--color-on-ink`. A rule that sets `background: transparent`
resets the image too, so the hover leaves white on white. Fix: write `background-color: transparent`
on ghost buttons; keep the shorthand only in rules that intentionally cancel the hover.

**A button stays black after a tap.** Touch screens keep `:hover` until the next tap elsewhere.
Fix: hover fills live in `@media (hover: hover)`; touch feedback lives in `@media (hover: none)` on
`:active`.

**The phone looks like a different product.** Mobile CSS added its own radii, pill chips, soft grey
borders, shadows and hex colours. Fix: phone styles use the same tokens as desktop (`--radius`,
`--rule-width`, `--color-ink`, dashed dividers); a hex literal in a mobile file is a defect.

**Rounded system with square desktop.** If the system radius is 0, nothing on the phone is rounded:
FAB, chips, composer buttons, menus, grips. BPMN or chart shapes keep their own notation.

## Layout

**The main action is missing.** The submit button showed only after typing on the phone. Fix:
always render the primary action, disabled while empty, as on desktop.

**The phone has fewer features than desktop.** Upload and blank-document actions were dropped to
"simplify". Fix: walk the desktop screen control by control (PATTERNS.md) and give each a phone
place; simplify by layout, not by removal.

**Empty space at the top, clutter at the bottom.** Fix: the visual fills the free height above the
form; the form sits slightly below the middle; secondary rows (resume, examples, long copy) go to a
drawer or disappear.

**Hero visual too small or too big.** A fixed-size SVG scaled into a strip. Fix: choose a layout
variant from the container's aspect ratio (ResizeObserver, wide vs tall geometry), cap the size per
variant, and fall back to the wide variant when ResizeObserver is missing (tests run in jsdom).

**Overlay labels truncated to "Подря…".** A custom overlay duplicated lane names on a narrow edge.
Fix: remove the overlay; the canvas already draws the labels.

**Watermark climbs with the chat sheet.** It was pinned to the bottom of a canvas that shrinks when
the sheet opens. Fix: pin it to a corner the sheets never move (top right under the fit button).

**Menu items cut off or a submenu leaves a blank band.** A sliding two-pane menu kept the height of
the taller pane. Fix: one flat list with the desktop groups and headings, scrollable within the
visible height.

## Motion and layering

**Menu or drawer disappears instantly.** `<details>` and conditional rendering unmount on close, so
no exit animation can run. Fix: keep the element mounted for the exit with a presence hook
(`usePresence(open, ms)` → `data-state="open|closed"`), animate `data-state='closed'` with the
system exit keyframe, and close on outside pointer, Escape and after choosing an item.

**Escape inside a menu closes the whole drawer.** The dialog's `cancel` fires on the same key.
Fix: the menu listens in the capture phase and calls `preventDefault()` and `stopPropagation()`.

**A popup shows through the rows below it.** Rows animated with `animation-fill-mode: both` create
their own stacking contexts, and later rows paint over the popup. Fix: the row that owns an open
popup gets `position: relative; z-index: 2` (`:has(.popup)`).

**Half the overlays animate and half do not.** Fix: list every overlay on the screen (sheets,
menus, drawers, toasts, popovers, element toolbars, rename forms) and give each an enter and a
faster exit from the motion tokens.

## Tooling

**Vite serves a blank page or unstyled component after a file is rewritten.** Writing a file by
truncating it first (`cat > file`) lets HMR read it empty and cache that. Fix: write files
atomically (editor or one write call), or touch the file again and reload.

**Git Bash turns `/` into a Windows path.** Arguments like `/` become `W:/Git/`. Fix: pass routes
without the leading slash; `root` means `/`.

**Phone shots taken with a narrow desktop window.** Width alone keeps hover, fine pointer and no
touch, so hover bugs and touch layouts stay invisible. Fix: emulate a device (`isMobile`,
`hasTouch`, device scale) as `phone-audit.mjs` does.
