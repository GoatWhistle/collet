---
name: brochure-bifold
description: "Use when composing a jury handout folded once in half, with a cover, a technical and solution spread, and the team on the back."
---

# Half-fold jury handout

Use the shared [brochure workflow](../brochure/SKILL.md) for sources, tokens, preview and output.
Run its identity sync after product design changes; retain this format's physical map.
This skill owns `fold=half`: one landscape sheet folded into four portrait faces. This is not a
multi-sheet booklet; do not impose signatures, introduce blank pages or add a binding workflow.

## Panel map

Directions below describe a flat sheet viewed upright, left to right:

| Side | Left half | Right half |
| --- | --- | --- |
| Inside | Technical approach and method | Solution demonstration and business value |
| Outside | Team back | Cover with solution and source-code links |

The left inside panel closes over the right. Its reverse is the cover. The flat outside reverses
physical panel order while keeping the text upright. The closed object has the team's identity
on the back and the solution promise on the front.

## Cover

Lead with the product name, supplied mark and one clear user outcome. Use one deliberate visual
gesture derived from the product, leaving enough room for the two labelled QR codes and readable
destinations. The team name and site belong on the back.

The half-width cover has more space than a gate door, but it still has one job: explain why the
judge should open it. Do not move the entire internal pitch onto it.

## Inside spread

Treat the two pages as a shared explanation with a clear centre fold, not two unrelated flyers.
Let the right half carry the largest screen, prototype photo or mechanism visual. Give it a
caption naming the action and observed result. The left explains the method that produced that
result, using a short process or architecture diagram and concise supporting copy.

Business value accompanies the demonstration: the user, change in work and supported measure or
labelled hypothesis. One useful comparison is enough. Show a limitation next to the proof rather
than hiding it on the back. Avoid shrinking text to fit a second full business essay.

A sequence or background may connect across the spread; labels, QR codes and important details
must stay clear of the gutter. Keep a real screenshot on one half unless a carefully prepared
panoramic image tolerates the fold. Shared alignment and a continuing diagram can unite the
spread without cutting the principal visual in two.

## Back

Use the original whistling goat and GOATWHISTLE wordmark at a confident scale. Below it, include supplied
team members and their contributions, a small next-step line where useful and the team-site QR.
Keep the back readable as a standalone contact surface after the presentation.

## Format-specific checks

```bash
npm run brochure:pdf -- --fold half --paper A4 --profile office
```

An A4 sheet closes to 148.5 x 210 mm; A3 closes to 210 x 297 mm. Inspect the cover at actual size,
the fully open spread and the back. Verify the solution and code links stay findable without
opening, the inside's technical and business material supports the same example, and nothing
essential disappears into the gutter. The PDF has two imposed sheet sides, not four separate
portrait pages. Read the shared [print guidance](../brochure/PRINT.md) and fold one physical proof.
After a design sync, compare the cover symbol with the deck and README, then check that the
type and spacing roles still connect the two inside halves without reducing the gutter.
