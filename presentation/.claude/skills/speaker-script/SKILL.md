---
name: speaker-script
description: Write the spoken defense text in SPEECH.md — timed per slide at 120–135 words per minute, cumulative timing table, [→] key presses, one-phrase handoffs between speakers, a 3-minute version and a cut-first list — and sync notes.js. Use for a speech, talk track, speaker notes or timing — «текст выступления», «спич», «что говорить», «тайминг», «заметки докладчика», «сократить до 3 минут», «кто что говорит», "speaker script".
---

# Speaker script

Turns the slide cards in `plan.md` into `SPEECH.md`, the text the speakers rehearse word for word.
The spoken text is in the defense language; headings and tables stay as in the template.

## 1. Budget

From `plan.md`: talk length, slide list, speakers. Target the talk minus 10–15% reserve (7:00 →
6:00–6:20 of speech). Pace 120–135 words per minute, so a 30-second slide holds 60–65 words.

Done when: the `SPEECH.md` table lists every slide with a speaker, seconds and a cumulative time
that ends inside the reserve.

## 2. Write each slide

One section per slide: `## N. Title: 0:25 (1:14)`, slide time and cumulative time.

- First the claim, then the proof. One idea per sentence, sentences under 15 words.
- Say what the slide does not: the reason, the example, the consequence. The speaker never reads
  the slide: no sentence of the speech repeats the slide text word for word, the speaker faces the
  room and turns to the slide only to point at the visual.
- The last line of the speech is «Готовы к вашим вопросам» (in the deck language) on the final
  slide; no «Спасибо за внимание».
- The end-to-end example is named the same way on every slide.
- Numbers are spoken as words, exactly as in `numbers.json`, with the unit and what was measured:
  «шестьдесят процентов на тысяче отложенных закупок», not «60%». A value in brackets `[N]` is
  waiting for a measurement; if it never comes, the whole phrase is deleted, never replaced by
  «примерно».
- Limitations marked `[HONEST]` in the cards are said aloud on their slide.
- `` `[→]` `` marks every key press: one per step and one per slide change, on its own line where
  the press happens.
- Greeting and team introduction take one sentence on the cover, then the promise.

Count words per slide and fix the sections that are over:
`npm run words -- SPEECH.md 125`.

Done when: every section is within ±10% of its seconds at the chosen pace and the total fits step 1.

## 3. Speakers and handoffs

- Each speaker owns a continuous range of slides; the demo operator owns the demo slot.
- A handoff is one phrase that names the next speaker and the next topic:
  «Дальше {{ИМЯ}} покажет, как мы это проверили». The next speaker starts with content, no greeting.
- Mark handoffs in the section of the slide where they happen: `**Handoff:**`.

## 4. 3-minute version

A table in `SPEECH.md`: which slides stay, seconds each, what is said. Keep cover, solution,
working product, the heaviest mechanic, measured, final; fold the rest into one sentence each.

## 5. Cut first

An ordered list of what goes when the talk runs late, each item with the seconds it saves:
architecture details, the second mechanic, the done/next slide, demo extras. The speaker cuts from
the top of the list without thinking.

## 6. Sync notes.js

For each slide: `time` equals the section's seconds, `say` holds 2–4 cue lines (not the full text),
`caveat` holds the `[HONEST]` lines and answers to the question that slide invites. The presenter
window (`S`) then shows the plan against the clock.

## 7. Rehearse

Read aloud with a stopwatch, log each run in §Rehearsal log, adjust the text, not the pace.

Done when: two consecutive full rehearsals land inside the reserve, and the times in `notes.js`,
`SPEECH.md` and `demo-runbook.md` agree.
