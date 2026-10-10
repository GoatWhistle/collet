---
name: deck-motion
description: Animate deck slides with the engine's choreography — --d/--t classes under .play, data-steps with slide.step hash links, R replay, pathLength line drawing, offset-path runners, count-up, seeded generative scenes, the QR assembling from the center, a cover animation that acts out the product name, one reduced-motion flag — and decide when a rendered hyperframes video fits better. Use for slide animation or motion in the deck — «анимация слайда», «оживи слайд», «анимация обложки», «QR анимация», «шаги на слайде», "animate slide", "slide transition".
---

# Deck motion

Motion on a slide is a diagram that moves: it shows the mechanism in the order the speaker
explains it. Snippets for every technique are in [recipes.md](recipes.md).

## Principles

- Each movement shows a step of the mechanism: data flows along the trace, a value settles, a bar
  grows to the measured value. If removing a motion loses no meaning, remove it.
- Content slides reach a readable state within 1.5 s; the cover within 3.5 s. Anything the speaker
  talks about later is a step (`data-s`), not a long delay.
- Easing and durations come from the product tokens (`--ease-out`, `--ease-in-out`, `--dur-*`).
  No bounce, no elastic. At most one quiet loop per slide (a runner), marked `only-motion`.
- Deterministic: generative scenes use `deckKit.rng(seed)`, never `Math.random`, so the rehearsal,
  the defense and the PDF show the same picture.
- The last step is the PDF page and the reduced-motion frame: it must contain everything.

## Engine contract

| Need | How |
| --- | --- |
| Enter choreography | Classes `.a` rise, `.f` fade, `.s` scale in, `.pop`, `.w` wipe, `.dr` line draw. `--d` delay and `--t` duration in seconds, inherited, so set them on a group. Runs when the slide gets `.play` |
| Steps | `data-steps="N"` on the section; `data-s="k"` shows from step k, `data-until="k"` hides after k, `data-at="1,3"` adds class `.at` exactly at those steps. A step element is not also an `.a/.f` element: wrap it |
| Address | Hash `#5.2` is slide 5, step 2; the build fails on a step above `data-steps` |
| Replay | `R` re-adds `.play`, restarts counters and QR, calls `scene.enter` again |
| Line drawing | `<path pathLength="1" class="dr">`; works for any SVG shape |
| Runner along a path | `.runner` inside a box the size of the SVG viewBox, `deckKit.followPath(runner, path)` in `init` |
| Count-up | `data-num="key"` plus class `count`; counts to the value from `numbers.json` |
| Scene logic | `scene.js`: `deckScene(id, { init(el), enter(el, step, dir), step(el, step, dir), leave(el), key(el, event) })` |
| Tween | `deckKit.tween({ from, to, dur, delay, curve: "out" \| "inOut" \| "linear", update, done })` returns a cancel function |
| Letters | `deckKit.letters(el)` splits text into spans with `--i` for staggered reveals |
| Reduced motion | `deckKit.reduced` and class `html.is-reduced`: one flag for prefers-reduced-motion, `?static` and `?print`. CSS animations jump to the end, tweens and the QR draw the final frame, `only-motion` elements hide |

## Animate a slide

1. Write the sequence as sentences first: what appears, in which order, and which spoken words
   each part lands on. Map spoken pauses to steps.
2. Build the static last frame; check it with `?static`.
3. Add choreography classes and `--d` per group; steps for what the speaker introduces later.
4. Add `scene.js` only for what CSS cannot do: values from data, generative layouts, tweens.
5. Check frames: `npm run shots -- --slide <n> --at 0.3,0.8,1.5,3`, then press `R` live.

Done when: the slide reads at 1.5 s, every step lands on its spoken sentence, `?static` and the
PDF page show the full content, and there are no console errors.

## Cover: act out the name

The cover animation encodes what the product name means (skill `naming` keeps the one-phrase
origin of the name).

1. Write the meaning as a verb: calibrates, connects, filters, finds, traces.
2. Pick one movement that performs that verb in under 3.5 s using the product's real mark: a dot
   oscillates with decaying amplitude and settles (calibrates); strokes draw the wordmark (traces,
   schemes); scattered points snap into a grid (organizes); a scan line stops on the mark (finds).
3. Build it from the logo's SVG paths, never a redraw. The final frame is exactly the static lockup.
4. The promise line and team appear after the name settles.

## QR on the final slide

`<div class="qr" data-qr="https://..." data-delay="0.5"></div>`: the build computes the matrix at
error-correction level H, so the deck needs no QR library at runtime. Modules fly in along rays,
delayed by distance from the center; the three finder squares arrive separately with a quarter
turn; a final solid layer guarantees a clean scan. A `.qr-mark` child (the product mark, about 17%
of the side) clears the 7×7 center. Test the scan from a phone at 3 m off the projector or from
the screen at half size.

## When to render video instead

Use the `hyperframes` plugin when the output is a file, not a live deck: the submission video,
a teaser, a social clip, an animated title for video, anything synced to voice-over or music, or a
continuous sequence longer than about 20 s. The deck stays in this engine because the speaker
controls the pace and the deck runs offline from one file. Embedding a rendered clip into a slide
is a last resort: it inflates `dist/deck.html` and cannot step with the speech.
