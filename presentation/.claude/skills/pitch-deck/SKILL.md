---
name: pitch-deck
description: Plan and build the defense or pitch deck — criteria-weighted outline, a card per slide in plan.md, the default slide order, kickoff, checkpoint and no-speaker variants, then the HTML slides in src/slides. Use when asked to make, plan, restructure or rewrite a presentation, pitch or slides — «сделай презентацию», «питч», «структура презентации», «слайды для защиты», «дека», «стартовый питч», «чекпоинт», "pitch deck", "defense slides".
---

# Pitch deck

The procedure from evidence to slides. The rules every slide obeys (titles, numbers, filler words,
visual system, final slide) live in [AGENTS.md](../../../AGENTS.md); this skill does not repeat them.

## 1. Frame

Read `context/PLATFORM.md`, `context/requirements.md`, `context/TASK.md`,
`docs/for-jury.md` and `evidence.md`. Fill `plan.md` §1 Regulation and §2 Criteria.

Done when: talk and Q&A minutes, format, who switches slides and the deck language are filled;
every criterion has its weight; every organizer memo item is a row in §6. Unknowns are questions in
`context/open-questions.md`, not guesses.

## 2. Variant

- Defense or final pitch: continue here.
- Kickoff pitch, checkpoint, international or no-speaker deck, 3-minute slot:
  [variants.md](variants.md), then come back to step 3.

## 3. End-to-end example

Pick one real input the product handles today: real data, a result checked by hand, reproducible
on the demo stand. Prefer a typical case over an impressive edge case that fails one run in three.
Fill `plan.md` §3.

Done when: the example has a source, a hand check (who, when, verdict) and a slot on slides 2, 4
and 7 of the default order.

## 4. Slides and time by weight

Budget the talk minus 10–15% reserve, 30–50 s per slide. Give each criterion slides and seconds
roughly proportional to its weight; a criterion of 25% or more gets its own slide with direct
proof. Default order, drop or merge rows whose criterion carries no weight:

| # | Slide | Job |
| --- | --- | --- |
| 1 | Cover | Product name, the promise in one line, team, event. The cover animation acts out the name |
| 2 | Problem | The example failing today, one sourced number for cost or scale |
| 3 | Solution pipeline | Input to output on one trace, the key mechanic highlighted |
| 4 | Working product | The example going through the real product: live demo or real screens |
| 5–6 | Key mechanics | The 1–2 mechanisms behind the heaviest criteria, each a living diagram |
| 7 | Explainability | Why this result for the example: sources, reasons, what is unknown |
| 8 | Measured | Method in one line, baseline versus ours, the boundary where it fails |
| 9 | Architecture | Only what explains quality or constraints: offline, data stays, replaceable parts |
| 10 | Done, in progress, next | Three columns, no percentages, statuses from `evidence.md` |
| — | Business | Only if a criterion judges it: user, cost, path to a pilot, sourced numbers. Skill `competitors` for the comparison |
| 11 | Final | 3–4 proof lines, «Готовы к вопросам», QR |
| A1… | Appendices | Details for questions: metric tables, data, limitations, extra screens |

Fill `plan.md` §2 (criterion → slides, seconds) and §4 (slide list with cumulative time).

Done when: every criterion with a weight maps to a slide; the cumulative time fits the budget.

## 5. Cards

Write a card for every slide in `plan.md` §5 using [slide-card.md](slide-card.md). Gaps get a
marker in TODO, never an invented value.

Done when: every field of every card is filled or carries a marker; every number on a card is a
`numbers.json` key backed by an `evidence.md` row; open markers are listed in §7 with an owner.

## 6. Slides

For each card:

1. Copy the closest example from `src/slides/` to `src/slides/NN-id/`, rename the section `id`.
2. Title and on-slide text from the card; numbers through `data-num`, the source line through
   `data-source` where the jury reads without a speaker.
3. The visual: product components and tokens, motion per skill `deck-motion`.
4. `notes.js`: `time` from the card, 2–4 cue lines from "Speaker says", caveats from `[HONEST]`.
5. Check it live with `npm run dev`.

Done when: `npm run build` passes, `npm run shots` reports no console errors and no overflow, and
every slide's last step reads correctly with the sound off.

## 7. Hand-off

Speech: skill `speaker-script`. Demo: `demo-runbook`. Questions: `jury-qa`. Before the first full
rehearsal and again before the defense: `deck-audit`, then `npm run build:final` and `npm run pdf`.
