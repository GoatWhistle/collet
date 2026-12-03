---
name: presentation
description: "Use when creating or revising the defense deck, preserving slide order and timing."
---

# Presentation

The deck lives in `src/slides`. Whatever the input, the output is a deck in the deck language, at
the regulation (6:00 by default). Rules for slides: `presentation/AGENTS.md`, relative to the
repository root.

## 1. Read the input

| The user gave | Treat it as |
| --- | --- |
| A structure: list of slides, theses or sections | The outline. Map each item onto the 12 template slots in `plan.md` §4; extra items become appendices or merge; missing slots are filled from `context/` and `docs/` |
| A ready text: speech, article, notes | Split it into beats of 25–45 s; each beat becomes a slide with its thesis and visual; cue lines go to `notes.js` |
| A rough idea or "по вайбу" | A brief. Draft the thesis, the end-to-end example and a 12-slide outline from `brief/`, `context/`, `docs/` and the product; show the outline in one message, then build without waiting unless a fact is missing |
| A change: edit, add, remove, reorder slides | An update. Change the slides and their `notes.js` in the same turn |
| Nothing new, "проверь презу" | An audit: fill `plan.md` §8 from the slides alone, as a juror who missed the speech |

Missing facts (numbers, links, team name) become `[N]` markers or `{{placeholders}}`, listed at the
end; never invented. The deck language is the one the user asks for; ask only if the request and
`brief/PLATFORM.md` both leave it open.

## 2. Plan

`plan.md`: regulation, criteria and weights, the end-to-end example, the slide list with seconds,
a card per slide in `plan.md` §5. For a text input, the cards come from the beats.

## 3. Slides

Build or change the slides from the cards: cover and final per `deck-cover-final`,
motion per `deck-motion`, the product's look per `deck-design-sync`, charts per
`storytelling-with-data`. `npm run build` and `npm run shots`; look at the shots.

## 4. Final build

Before the defense: `npm run final` writes the self-contained `deck.html` and `deck.pdf` to
`dist/`.

## 5. Report

One short message: what was built or changed (slides by number), the planned time against the
regulation, open markers with what is needed to close them, and the commands to view it
(`npm run dev`, `npm run pdf`).

Done when: `npm run build` passes, the shots were looked at, and the open markers are listed.
