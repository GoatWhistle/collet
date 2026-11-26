---
name: brochure-zfold
description: "Use when composing a jury handout with three equal panels folded as a Z, with content on six faces and a sequential reading path."
---

# Equal-third Z-fold handout

Use the shared [brochure workflow](../brochure/SKILL.md) for sources, tokens, preview and output.
Run its identity sync after product design changes; retain this format's physical map.
This skill owns `fold=z`: two opposite-direction folds, three equal panels. The user selected
this construction. Do not substitute a roll fold or narrow a tuck panel.

## Panel map

Directions below describe a flat sheet viewed upright, left to right:

| Side | Left third | Centre third | Right third |
| --- | --- | --- | --- |
| Inside | Technical approach | Solution and demonstration | Team |
| Outside | Worked example and demo QR | Business and value | Cover |

In the physical inside coordinate system, the left panel folds forward and the right panel
folds backward. Closed, the left panel's reverse is the cover; the right panel's front is the
team back. The flat outside reverses physical order but keeps every face upright.
Check that arrangement in the viewer before designing a reading sequence from the table.

## Reading sequence

The cover introduces one promise and a visual reason to open. Its first opening reveals the
technical approach and the example; fully extended, the inside explains the solution and leads
to the team. Turning the extended sheet gives the business argument and access links.

Each face therefore needs a useful local conclusion. Do not write a sentence that continues
across a hidden fold, or assume the business panel sits beside the technical panel on one side.
Repeat a small product cue or the example's name where it helps a judge reorient.

## Compose the six faces

- **Cover:** product name, short user outcome and one strong visual motif. Avoid a compressed
  slide deck's table of contents.
- **Solution:** a tightly cropped real screen or one vertical mechanism diagram, with the action
  and result in short captions. The thirds are narrower than the gate's centre: simplify the
  example, not its font size. Give one verified finding its source and limitation when available.
- **Technical:** input, transformation and output, then the non-obvious implementation decision
  or fallback. Do not spend the entire face listing framework names.
- **Business:** user situation, change in work and evidence of value, or a clearly labelled
  experiment. Use a compact comparison only if its underlying claims exist.
- **Worked example:** show an input and its visible result from the same project. Keep the
  demo QR here, beside that result. Place the source-code QR underneath the technical explanation.
  A missing destination uses a non-scannable QR specimen at the final physical size.
- **Team:** a clear GOATWHISTLE identity, supplied contributors and roles, and the team website.
  It is also the back when folded, so it must work without its neighbours.

Give neighbouring panels different visual jobs within one design system: a real screen, a flow,
a comparison and authored type. Do not turn all six into the same icon/title/paragraph card.
Panoramic backgrounds may cross folds; text, faces and QR codes stay within individual safe areas.

## Format-specific checks

```bash
npm run brochure:pdf -- --fold z --paper A4 --profile office
```

At A4, the panels are exactly 99 mm wide; at A3, 140 mm. Inspect the closed front and back,
the unfolding transition and both complete flat sides. Check business and links can be found
without guessing the fold direction. Confirm opposite-direction folds on one physical proof;
folding both panels inward produces a different handout. Read the shared
[print guidance](../brochure/PRINT.md) before production.

After a design sync, check the vertical diagram's labels and the two QR/link blocks at actual
size; a wider product font must be handled by editing the composition or copy.
