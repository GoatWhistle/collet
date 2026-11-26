# Physical output

Read for PDF export, imposition, folds or a print-readiness claim. The implementation's geometry
is in `presentation/brochure/geometry.mjs`; use its panel widths and print sides rather than
reconstructing them in a second renderer.

## Dimensions

| Paper | Flat landscape sheet | Gate, nominal panels | Z panels | Half panels |
| --- | --- | --- | --- | --- |
| A4 | 297 x 210 mm | 74.25 / 148.5 / 74.25 mm | 99 / 99 / 99 mm | 148.5 / 148.5 mm |
| A3 | 420 x 297 mm | 105 / 210 / 105 mm | 140 / 140 / 140 mm | 210 / 210 mm |

These are trim sizes. Gate `gateInsetMm = i` makes the doors `W/4 - i/2` and the centre
`W/2 + i`, preserving the sheet width and creating a closure gap of `2i`. Zero preserves the
user's literal quarter/half/quarter construction. The stock and printer determine a production
allowance: do not describe zero as universally correct or adjust it without checking the proof.
Equal-third Z folds and half folds do not have a tuck-panel allowance.

## Sides and physical orientation

There are two PDF pages: outside first, inside second. Both are upright flat sheets.
The outside reverses physical panel order relative to the inside. Text and images themselves
are never mirrored. Never reorder by the visible cover alone; inspect the closed 3D object and
the selected format's two flat maps together.

For an office landscape sheet, start with duplex flipping on the short edge, actual size / 100%,
no browser headers or footers, and no "fit to page" scaling. Printer drivers differ. Mark the
top edge of one test sheet, print both sides, fold it and confirm orientation before the run.
If the device has no duplex, follow its tray orientation using that same marked-sheet test.

## Output profiles

- `office`: the selected paper size, no bleed. Essential content stays at least 5 mm from trim
  edges and folds. Keep an unprinted outer margin when the printer cannot print to the edge.
- `press`: 3 mm bleed on every edge; total PDF size is 303 x 216 mm for A4 or 426 x 303 mm for
  A3. Trim marks sit outside the final sheet. Edge backgrounds or photographs must really extend
  into the bleed. The gate cover illustration continues into the side bleed, so the two halves
  meet after trimming. For a gate proof on an office printer, check whether the device can print
  to the two side edges that will meet when folded.
- `--proof`: include orientation labels and fold/safe guides for a test copy. These marks do not
  belong in final artwork. Proof and press settings are command-line options; the viewer keeps
  only the essential controls.

`npm run brochure:pdf -- --fold z --paper A3 --profile press` exports one variant.
Use `--strict` when printing actual project content; use `npm run brochure:final` for the
configured release. The generic draft is expected to fail strict checks.

Browser PDFs are RGB output, not PDF/X, CMYK separation, an ICC proof or a promise of exact
physical colour. Confirm the print shop's accepted format, bleed and fold allowance before a
production order. Avoid replacing the product palette just to imitate a paper stock on screen.
The handout and viewer use Russian copy and the light product tokens; there is no language or
theme option.

## What to inspect

Check the exported file's media box and that there are exactly two pages at the intended size.
Confirm text is selectable, fonts are embedded and no remote assets are required. At actual size,
read the smallest copy; reduce content instead of shrinking it until it fits.

Keep each QR on a single panel with its quiet zone intact, strong contrast and a readable URL.
Keep the destination short enough that the modules stay resolvable at the actual printed size.
Check the encoded destination digitally, then scan the real paper at the expected reading
distance and lighting. Previewing a QR at 1440 px does not verify the printed result.

Print a single physical proof of the chosen variant. Fold it in the correct direction and inspect
top-edge alignment, closure, reading order, margins, image crop and scanning. Thick stocks may
need creasing. Record printer, stock, scaling and fold allowance with the outcome; a browser-only
check leaves those production properties unverified.

## Reference basis

Printer guidance distinguishes equal-panel Z folds from gate and roll-fold allowances:
[Printlogik fold types](https://support.printlogik.co.uk/product-guides/which-fold-for-my-leaflet/)
and [panel widths](https://support.printlogik.co.uk/product-guides/folded-leaflet-panel-widths/).
The 3 mm bleed and 5 mm safety margin above are this template's defaults, not a claim that every
printer uses the same specification.
