---
name: brochure-gatefold
description: "Use when composing a jury brochure whose two quarter-width doors reveal a half-width centre, with technical and business panels inside."
---

# Gate-fold jury handout

Use the shared [brochure workflow](../brochure/SKILL.md) for content sources, design tokens,
preview and output. This skill owns the quarter/half/quarter editorial structure, `fold=gate`.
Run the shared identity sync after product design changes; retain this format's physical map.
The opening is the reveal: a judge sees a promise, opens the doors and finds the working example.

## Panel map

Directions below describe a flat sheet viewed upright, left to right:

| Side | Left quarter | Centre half | Right quarter |
| --- | --- | --- | --- |
| Inside | Technical approach | Solution and demonstration | Business and value |
| Outside | Right cover door and code QR | GOATWHISTLE team identity | Left cover door and solution QR |

The outside view reverses physical order. When folded, the outside right panel becomes the
left door of the front cover; the outside left panel becomes its right door. The centre's back
is the back of the closed handout. Never mirror the printed text.

## Closed front

The two closed doors are one cover, not an introduction beside a separate link page. Continue
the headline phrase across them, align their typography and join one shared illustration at
the seam. Keep the product mark and name at the top. Place one solution QR at the bottom of
the left door and one code QR at the bottom of the right, with labels and readable destinations.
The shared artwork is rendered as matching slices of one SVG; flat outside order stays reversed.
Keep words, logos and QR codes within each door's safe area while the supporting illustration
crosses the seam. Keep the team name and site on the back panel.

## Inside reveal

- **Centre:** one end-to-end example and the largest visual: a real product screen, prototype
  photo or a diagram of the distinctive mechanism. Caption the action and observable result.
  Add one supported finding and its limitation where available. Avoid a dashboard montage.
- **Technical door:** explain the path from input to result, the decision that makes the
  implementation different, and the important boundary or fallback. A small flow plus short
  captions beats a list of technology logos. The stack is supporting information.
- **Business door:** name the user and their costly or difficult situation, the change in their
  work, and how the value is measured. Show a before/after or causal comparison when supported;
  otherwise label the hypothesis and experiment. Do not print an invented ROI.

The three inside faces must share an example and vocabulary. Make the centre readable on its
own; the doors answer a juror's technical and commercial follow-up questions.

## Back

Give the original whistling goat and GOATWHISTLE wordmark room to be memorable. Include the team website QR
and a concise contributor/role block when real names are supplied. Use the unchanged source at
`assets/brand/goatwhistle-original.jpg`; preserve the goat's whistle and sound waves exactly.
Do not substitute a redesigned mascot. The back should stay quieter than
the inside demonstration and should not repeat its technical pitch.

## Format-specific checks

```bash
npm run brochure:pdf -- --fold gate --paper A4 --profile office
```

Check both closed doors, the complete inside and the back; inspect each narrow panel in its
flat map rather than adding independent door controls to the viewer.
After a design sync, check the reused product mark and the illustration join on the closed
cover; headline baselines and both QR safe areas must still align across the two doors.
Ensure narrow doors have enough line length and QR space at actual size. Keep important content
at least 5 mm from folds and trim, and read [print guidance](../brochure/PRINT.md) for the
`gateInsetMm` closure allowance. The physical proof decides whether the selected stock closes
cleanly; the nominal 25/50/25 preview does not prove that.
