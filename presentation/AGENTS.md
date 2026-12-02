# Presentation rules

Everything for the defense lives here: the deck engine (`src/`, `tools/`), the working files
(`plan.md`, `pitch-evidence.md`). Pitch skills live in
the shared root [`skills/`](../skills/) directory, discovered by both agents through their root
skill symlinks. Repo-wide rules in [../AGENTS.md](../AGENTS.md) apply too.

Printed jury handouts live in `brochure/`, with copy in `src/locales/ru/brochure.json`.
Use `brochure` and the matching `brochure-gatefold`, `brochure-zfold` or `brochure-bifold` skill.
The three formats share content, physical geometry, product tokens and print output. Keep the
viewer simple: format, unfold/fold, turn, flat sides and print; advanced production
settings belong in export commands. The user's explicit scope for this tool is desktop, Russian
and light only; do not add phone adaptation, language switching or a dark theme. Instructions
and command details: [brochure docs](../docs/brochure.md).
The canvas fills the remaining window height. Do not restore descriptions, gesture hints, draft
notices, print-help blocks or a paper selector. Paper dimensions sit in a canvas corner; paper
selection belongs in configuration or export commands.

Language: everything an agent reads (this file, skills, the working files' headings and instructions)
is English. Everything the audience sees or hears (slide text, `notes.js`, spoken lines, on-screen
labels) is in the defense language from `../brief/PLATFORM.md`, Russian by default. Code follows
the repo code rules: no comments, English identifiers, Cyrillic only in `src/locales/ru/`.

## Inputs

Read these before planning or changing any slide:

- `../brief/TASK.md`: the task statement.
- `../brief/PLATFORM.md`: the regulation (talk and Q&A minutes, on site or online, video limits,
  submission fields and character limits) and the organizer memo with mandatory slides.
- `../brief/requirements.md`: judging criteria with weights. Slide time follows the weights.
- `../docs/for-jury.md`: what the jury must take away. The deck tells the same story.
- `pitch-evidence.md`: what is proven, how and when. A claim without a row there is not made.

Missing or ambiguous regulation goes to `../context/open-questions.md` as a question. Never guess
minutes, limits or criteria.

## Deck defaults

- **Talk length.** About 6 minutes by default: regulation `data-duration` 360 s in
  `src/shell.html`.
- **HTML only, one file.** Every deck is built in this engine as one self-contained offline HTML
  file: fonts, images, video, icons and QR codes are inlined, nothing is loaded from next to it or
  from the network. `npm run final` writes `deck.html` and `deck.pdf`
  to `dist/`. A mandated `.pptx` gets the slide images; the source of truth
  stays HTML.
- **Light theme.** The deck uses the product's light theme: `<html data-theme="light">` in
  `src/shell.html`. Dark only when the user explicitly asks for it, and then the whole deck switches
  in that one attribute. No slide sets its own theme, uses a literal color or leaves the palette;
  the build fails on `data-theme` inside a slide and on color literals in slide HTML or CSS. The
  cover and the final slide are light too.
- **Slides from the library or your own.** The 12 template slides are a starting point, not a
  fence. `library/` holds 200 layouts by category: problem, charts, quality and evidence,
  mechanism diagrams, product screens, people and team, business, closing (catalog:
  `library/README.md`, sheets: `npm run library`), added with `npm run slide:add`. Charts are
  drawn from data by the `data-viz` engine. When none fits the thesis, build the slide from the
  blocks in `src/core/css/blocks.css` and the chart types, and add a good generic one back to
  `library/`. Neighbouring slides never share a layout; a deck uses at least eight different
  layouts and at least three kinds of visual (chart, diagram, screen, number).
- **Language** is the one the user asks for (default: `../brief/PLATFORM.md`). Every slide text,
  `notes.js`, QR caption and `<html lang>` in `src/shell.html` use it; a language switch rewrites
  the texts, it never mixes two languages on a slide.
- **12 main slides** by default, the template ships them in order (skill `pitch-deck`). 10–13 only
  when the regulation forces it. Everything else goes to appendices after the final slide
  (`data-kind="appendix"`).
- **Harmony of text and visual.** One slide is one thesis plus one living visualization: a
  diagram, a flow, a chart or the product's own component, animated so it shows the mechanism.
  Text is captions to the visual, about 25 words beyond the title at most, no paragraphs, nothing
  under 20px. The visual carries the slide; text and picture never repeat each other.
- **The speaker never reads the slide.** Slide text is what the eye needs; the speech
  (`notes.js`) is what the ear needs, written separately. The speaker faces the room
  and glances at the slide only to point at the visual.
- **Only the slide on screen.** Content slides carry exactly two quiet marks: the product mark
  and name top left, the slide number (just `5`, never `5 / 12`) bottom right. The cover and the
  final slide have neither (`data-bare`). No progress bar, step dots, menu, toolbar, hint or notes
  overlay. Navigation is hotkeys and the clicker; notes and the timer live only in the separate
  presenter window (`S`). Do not add anything else on screen.
- **No fake icons or AI punctuation on slides**: no em dashes at all, no middle dots or pipes as
  separators, no arrow, check, cross or pointer characters (→ ✓ ✗ ▶), no emoji. Use inline lucide
  icons; flags from flag-icons, company logos from theSVG. The build fails on
  these characters in slide text, alt texts, deck strings and CSS `content`.
- **Everything is animated**: every slide has an entry choreography, the logo too, and nothing on
  a slide just appears. Motion follows the speech order (skill `deck-motion`).
- **No hidden steps.** A key press always changes the slide. Nothing on a slide waits for a press:
  everything arrives in the entry choreography within 2.5 s. A part that needs its own moment is
  its own slide. The build fails on `data-steps`, `data-s`, `data-at` and `data-until`.
- **The deck looks exactly like the product**: same tokens, fonts, radii, colors, icons, data
  components and logo (section below, skill `deck-design-sync`).
- **The title is short**: the thesis in at most 40 characters and 8 words, so it fits one line;
  `<em>` accents the words that make it true: `<h2 class="title">{{claim}} <em>{{proof}}</em></h2>`,
  for example «Ошибок втрое <em>меньше</em>», «Ответ <em>за 4 минуты</em>». The detail goes to the
  visual and the speech, never into the title. A topic label ("Архитектура", "Результаты") is not
  a title. The build fails on a longer title.
- Every figure on a slide comes from `src/data/numbers.json` with a source (see Numbers). An
  unmeasured figure is not claimed: the phrase is dropped from the slide and the speech, never
  softened to "about" or «примерно».
- Filler gets replaced by the measured fact or deleted: «уникальный», «высокая точность»,
  «масштабируется», «мощная платформа», «инновационный», «Добро пожаловать», and their English
  twins "unique", "high accuracy", "scalable", "powerful platform".
- One real end-to-end example, checked by hand, runs through the whole deck: the problem slide
  shows it failing today, the product slide processes it, the explainability slide explains it,
  the demo uses it.
- A limitation sits on the slide that makes the claim, in the same visual weight as the claim.
- A team slide only in the kickoff pitch, when the organizer memo requires one or when the user
  asks for it; layouts `33-team` and `124-team-grid` to `128-team-cards`.
- **Cover:** the animated logo (the mark assembles, the name appears letter by letter), the
  product name and the team name, then the one-line promise; the event in a quiet micro line.
  The animation acts out what the name means (skill `deck-cover-final`).
- **Final slide:** a striking visualization of the logo and the name, the line «Готовы к вашим
  вопросам» (or its equivalent in the deck language) and, on the same slide, QR codes to the live
  solution and the code that assemble with animation. Never «Спасибо за внимание» or "Thank you
  for your attention", no proof list here: the summary is slide 11.
- Mandatory items from the organizer memo are placed first; each one maps to a slide in `plan.md`.

## Visual system: the product 1:1

The deck is a continuation of the product, not a separate design.

- **Tokens.** `cd ../frontend && npm run tokens:export` writes `src/core/css/tokens.css`. That file
  is the contract: it is regenerated, never edited by hand, and no other deck CSS holds color,
  radius or easing literals. The single exception is the QR code, which stays black on white to scan.
- **Contract.** `tokens.css` declares the semantic layer twice, under `:root, [data-theme="light"]`
  and under `[data-theme="dark"]`. The deck reads the one set on `<html>`: light unless the user
  asked for dark. Until the first export the file holds neutral placeholders with the same names.

  | Group | Variables the deck reads |
  | --- | --- |
  | Surfaces | `--surface-base`, `--surface-raised`, `--surface-sunken` |
  | Text | `--text-primary`, `--text-secondary`, `--text-muted` |
  | Lines | `--border-subtle`, `--border-strong` |
  | Accent | `--action-primary`, `--action-primary-text`, `--focus-ring` |
  | Status | `--status-success`, `--status-warning`, `--status-danger` |
  | Type | `--font-sans`, `--font-mono` |
  | Shape | `--radius-sm`, `--radius-md`, `--radius-lg`, `--radius-pill` |
  | Motion | `--ease-out`, `--ease-in-out`, `--ease-drawer`, `--dur-fast`, `--dur-base`, `--dur-panel`, `--dur-slow`, `--dur-draw` |

  Slides read them through the `--deck-*` aliases defined in `src/core/css/deck.css`.
- **Fonts.** The product's own font files go to `src/fonts/`, with `@font-face` rules in
  `src/core/css/fonts.css`. The build inlines them.
- **Surfaces.** Every slide, the cover and the final included, sits on the base surface of the
  deck theme; cards use the raised and sunken surfaces. One accent; danger color only for what is
  actually broken or risky.
- **Data components.** Reproduce the product's own data components (score, badge, status, chart) on
  the same tokens. Use a screenshot only when the real screen is itself the proof.
- **Logo.** One source: `<template id="brand-mark">` in `src/shell.html`. Replace its paths with
  the product symbol from `docs/brand/symbol.svg`, split into `mark-base` and `mark-accent` (more
  parts are fine), never a redraw. Every `[data-mark]` element (cover, final, slide corner, QR
  center) is filled from it, so the logo changes in one place.

## Numbers

`src/data/numbers.json` maps a key to `{ "value", "source", "digits", "unit", "note" }`:

- `value`: a number (formatted for the deck language, animatable) or a string.
- `source`: a repo-relative file path, optionally with `#anchor`, or an http(s) URL. The file
  must exist and must ship: point into `docs/` (validation report, evidence), never into
  `brief/`, `context/`, `work/` or the working files below. The row in that file states sample size, date and how it
  was measured.
- On a slide: `<span class="num" data-num="key"></span>` prints the value, add class `count` to
  count up; `<span data-source="key"></span>` prints the source. Both elements hold plain text only.
- `npm run build` fails on an unknown key, an empty source or a missing source file.
  `npm run build:final` also fails on any `{{placeholder}}`, marker or digit on a slide outside
  `data-num` (mark a deliberate literal such as a year or URL with `data-plain`).

The working files `plan.md` and `pitch-evidence.md` are cut from
history at submission (`.claude/scrub-paths`); the engine, slides and data ship.

## Demo and backups

Three layers, every time:

1. Live demo on the prepared stand.
2. Backup recording of the same scenario, labelled «ЗАПИСЬ {{date}}» in the frame, stored
   locally, playable offline.
3. The deck as PDF (`npm run pdf`) on a USB stick and in the cloud, the second backup.

The speaker always says which of the three is on screen. A recording is never presented as live.

## Engine

```text
src/
  shell.html             stage, slide name and number template, icon set, brand mark, {{@styles}} {{@slides}} {{@scripts}}
  core/css/              tokens.css (exported), fonts.css, type.css, deck.css, motion.css, parts.css, blocks.css, brand.css, viz*.css
  core/js/               kit.js, qr.js, presenter.js, viz.js and viz-*.js (charts by family), engine.js
  locales/<lang>/        deck.json: UI strings and layout-specific key aliases
  slides/NN-id/          slide.html, style.css, scene.js, notes.js
  data/numbers.json      every figure with its source
  fonts/, img/           local assets, inlined by the build
library/NNN-id/          200 layouts, same folder format as slides (catalog: library/README.md)
tools/                   build, serve, pdf, shot, library, slide-add (Node, playwright-core)
dist/deck.html           one offline file: CSS, JS, fonts, images and QR matrices inlined
```

- A slide folder is `NN-id`; `slide.html` starts with
  `<section class="slide" id="id" data-title="...">`. Optional attributes:
  `data-bare` (no name and number: cover, final), `data-kind="appendix"`. Never `data-theme`.
- Icons: `<span class="ico" data-icon="name"></span>`, filled from `<template id="deck-icons">` in
  `src/shell.html`.
- `style.css` scopes every rule with `#id`. Asset paths in slides are relative to `src/`.
- `scene.js` calls `deckScene("id", { init, enter, leave, key })`; `notes.js` calls
  `deckNotes("id", { time, say: [...], caveat: [...] })`. `time` in seconds feeds the presenter plan.
- `<html lang>` in `shell.html` picks the locale and number formatting; `data-duration` on
  `.stage` is the talk length in seconds for the presenter timer.
- Animation contract (classes, charts, QR, reduced motion): skill `deck-motion`. The engine puts
  `.play` on the section itself, so slide CSS animates with `#id.play .part`.
- Charts: `<div data-viz="type" data-values="...">` or `data-from="key"` for a series from
  `numbers.json`; core files `src/core/js/viz*.js` and `src/core/css/viz*.css`, types in
  `library/README.md`.

Keys: arrows, space, Enter, PageUp/PageDown (clickers) and Home/End move between slides; `S` presenter window in a separate window (timer, plan, notes, next slide), `F`
fullscreen, `R` replay the slide, `B` or `.` blackout, `Esc` close. Letter keys work on the Russian layout too.
Click on the left third goes back, elsewhere forward. Hash `#5` opens slide 5.
Modes: `?static` (final frames, no motion), `?print` (all slides in their final frame, for PDF).
Reduced motion, `?static` and `?print` share one flag: CSS, tweens, counters and QR jump to the
final frame.

## Commands

Run in `presentation/`:

| Command | What it does |
| --- | --- |
| `npm install --silent` | Installs `qrcode` and `playwright-core` |
| `npm run dev` | Serves `src/` on `http://localhost:4173`, reloads on change, shows build errors |
| `npm run brochure` | Builds the standalone offline viewer at `dist/brochure/index.html` |
| `npm run brochure:dev` | Serves the brochure on `http://localhost:4174`; reload after source changes |
| `npm run brochure:pdf -- --fold gate --paper A4` | Exports two imposed sheet sides at physical size; `--all`, `--profile press`, `--proof` are optional |
| `npm run brochure:check` | Tests geometry, release checks, printed layouts, PDF sizes, desktop controls and offline assets |
| `npm run brochure:sync` | Exports frontend tokens and local fonts, then rebuilds and verifies the three folds |
| `npm run brochure:final` | Exports the configured brochure with strict content and link checks |
| `npm run build` | Checks and writes `dist/deck.html` |
| `npm run build:final` | Same with strict checks; must pass before the defense |
| `npm run readme` | Renders the README banner, buttons and badges from `readme/assets.html` and `readme/readme.json` into `docs/readme/` in light and dark, rebuilds the README rows, colors mermaid blocks with product tokens |
| `npm run readme:preview` | The README header as GitHub shows it, light and dark, in `shots/` |
| `npm run final` | Strict build, then `dist/deck.html` and `dist/deck.pdf`: the set that goes to the jury |
| `npm run library` | Builds the slide library into `dist/library.html` and contact sheets `shots/library-1.png` to `library-5.png` |
| `npm run slide:add -- <layout> <NN-id>` | Copies a library layout into `src/slides/NN-id` and renames its id in HTML, CSS and JS |
| `npm run shots` | PNG of every slide into `shots/`, fails on console errors or overflow; `-- --slide 3 --at 0.5,2` captures animation frames, `-- --width 1366 --height 768` checks scaling |
| `npm run pdf` | `dist/deck.pdf`, one page per slide in its final frame |

Chrome: `CHROME_PATH` points to a binary, otherwise Playwright uses the installed Google Chrome
(`CHROME_CHANNEL` overrides the channel).

## Skills

| Skill | Reach for it when |
| --- | --- |
| `presentation` | Any request for a deck: structure, text, vibe or an edit |
| `pitch-deck` | Planning or rebuilding the deck: outline by criteria, slide cards, kickoff and no-speaker variants |
| `deck-audit` | Checking the deck and numbers before a rehearsal or the defense |
| `deck-motion` | Animating any slide: choreography, charts, runners, counters; deciding when to render video instead |
| `deck-cover-final` | The cover and the final slide: logo assembly, name, team, «Готовы к вашим вопросам», QR assembly |
| `deck-design-sync` | Making the deck match the product 1:1: tokens, fonts, radii, icons, data components, logo |
| `storytelling-with-data` | Any slide with a chart or a table of numbers: chart choice, decluttering, one accent |

