# Jury brochure viewer

Confirmed 2026-11-26: reusable jury handouts; gate fold, equal-third Z fold and half fold;
interactive folding and rotation; physical print dimensions; product design tokens;
GOATWHISTLE attribution and website. The user selected the equal-third Z fold.

## Surface contract

Mode: Operate, with the physical artifact leading. Inherit the existing presentation token
contract and local fonts; this feature does not choose a new product identity.
First viewport: an actual two-sided folded sheet, a format switch, unfold and turn controls,
paper dimensions and a clearly visible print action. No promotional hero or KPI cards.
Signature interaction: folding the same panel surfaces that appear in the imposed print sheet.
Rotate by pointer or keyboard; folding and viewpoint remain separate. Keep only fold,
inside/outside/3D, unfold/fold, turn and print controls. Russian and light only, desktop only:
these explicit user choices override the template's usual language/theme/device matrix.
The canvas fills the remaining viewport. Dimensions sit in its bottom-right corner. Descriptions,
visible drag hints, draft notices, print-help and the paper switch are excluded by user request.

## Content architecture

- Gate: inside technical / solution / business; outside links / team / cover.
  When closed, the two doors show cover and links. The team occupies the full back.
- Z: inside technical with code / solution / team; outside worked example with demo / business / cover.
  The closed front is the cover and the closed back is the team. The business face is found
  by turning the unfolded sheet; avoid a story that depends on reading hidden text.
- Half: inside technical + method / solution + business; outside team / cover + links.
  The central image belongs to one panel; a supporting flow may continue across the spread.

The example issue describes the working brochure builder. Empty project URLs render QR specimens
with the same footprint as configured codes. The team panel includes the original whistling goat
and the working goatwhistle.ru QR.

## Print contract

A4 297 x 210 mm and A3 420 x 297 mm, landscape. Office output has no bleed and a 5 mm safe
zone. Press output adds 3 mm bleed on each edge, with trim marks outside the trim area.
Fold compensation is configurable and defaults to zero for the literal quarter/half/quarter
gate template; a print shop must supply the allowance for its stock. Z and half use equal panels.
Print sides are imposed outside first, inside second, with the reverse order of physical panels
on the outside. Artwork has no preview labels or fold guides. A separate proof retains guides.
Chromium PDFs use RGB; PDF/X, CMYK, binding thickness and printer registration are not certified.

## Desktop and accessibility

Inspect 1280/1440 px desktop widths only. All controls have 44 px targets, visible focus and
Russian dictionary labels. A flat, readable view is available independent of pointer gestures or
3D. Reduced motion shortens transitions. No sliders, theme switch or language switch.

## Verification

Geometry and outside imposition invariants, invalid config rejection, strict draft rejection,
standalone offline build, Russian/light desktop at 1280/1440, every fold and paper size,
panel overflow, exact two-page PDF media boxes, keyboard controls and no external requests.
Physical duplex alignment, actual fold allowance and paper QR scanning require a printed proof.
