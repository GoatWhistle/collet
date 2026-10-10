---
name: readme
description: Write or upgrade the root README.md in two phases, a working README while building and the product README at submission, with the section order, badge rules, hero screenshot and honesty checks. Use when creating, filling or rewriting README.md, adding badges or a hero screenshot, or the user says "README", "ридми", "оформи README", "витрина репо".
---

# README

The README is the product's front page: a judge reads it for two minutes and decides whether the
promise is real. The template is the root `README.md`; every `{{…}}` placeholder carries its own
guidance. Product language: Russian for a Russian jury, English for an international one (translate
headings, badge texts and anchors together, since anchors derive from headings).

## Honesty rules (every phase)

- A number exists only with its command or source one click away. Unmeasured is not claimed.
- "стенд" means walked on the running stand; code with tests is "код". Never round one up to the other.
- "Ограничения" is never empty and says the same as `docs/limitations.md`, strongest limit first.
- Describe the product as it is now. No development story ("сначала", "после аудита", "исправили").
- No marketing words: уникальный, инновационный, мощный, революционный, высокая точность,
  масштабируется, «Добро пожаловать», no emoji. A claim names the mechanism or the number instead.
- The team is the author. No agent or AI-tool names as author or source.
- No links into `context/`, `.claude/`, any `AGENTS.md`/`CLAUDE.md`, issues or PRs: they vanish at
  submission. Team-only text lives inside `<!-- scrub:start -->` … `<!-- scrub:end -->`.

## Phase 1: working README (kickoff → T − 8h)

Fill only what is true on `main` today; everything else keeps its template placeholder. Never put an
expected number or a planned feature into prose.

1. Header: name, promise and its two lines once the thesis is fixed (`hack-kickoff`), wordmark
   once `brand-identity` has produced `docs/brand/`.
2. "Запуск": the commands that work from a fresh clone today, the real ports.
3. "Ограничения": the current known gaps.
4. Update in the same PR whenever run commands, ports, the promise or a limitation change.

Done: every non-placeholder sentence is true on `main`, and the "Запуск" commands work from a fresh clone.

## Phase 2: product README (T − 8h, before `submission`)

Inputs: the thesis and three solutions from kickoff, `docs/for-jury.md`, `docs/requirements-map.md`,
`docs/evidence.md` with the validation report, `docs/limitations.md`. Finish those first (`jury-route`,
`docs-writing`); the README condenses them and never says more than they do.

Fill the sections in this order:

| Section | Content | Rule |
| --- | --- | --- |
| Header | `<picture>` wordmark, bold promise, two lines, CTA badges, anchor badges, stack badges | Badges per [BADGES.md](BADGES.md) |
| Hero | One screenshot of the main screen in a real run, `width="900"`, `<sub>` caption | See "Hero screenshot" below |
| Main rule | `> **Rule in one phrase.**` plus how code enforces it | Falsifiable: a reader could catch it broken |
| Идея | Problem with a sourced number, solution paragraph, name origin in one phrase | Problem before product |
| Три решения | Three columns: a claim, the mechanism, a checkable number or rule | Mechanisms, not features |
| Как это работает | `flowchart LR` up to ~8 nodes, one bold-lead paragraph per stage, links to architecture | The diagram shows the refusal path too |
| Посмотреть за две минуты | Шаг · Что сделать · Что увидите · Что это доказывает, 3–6 rows | Identical to the first steps of `docs/for-jury.md` |
| Что измерено | Method, sample, Метрика · Порог · Наше · База, "Где проигрываем", reproduce command | Numbers copied from the report the command writes. Nothing measured: drop the section and its badge |
| Критерии ТЗ | `<details>` table Требование · Чем закрыто · Статус | Statuses equal `docs/requirements-map.md` |
| Запуск | `cp .env.example .env`, `docker compose up --build`, addresses, dev mode in `<details>` | Works with no `.env` and no network |
| Документация | Table of the docs pages | Only pages that exist |
| Ограничения | Bold-lead bullets, strongest first, link to `docs/limitations.md` | Full strength, with numbers |
| Team block | Inside the scrub markers | Stays; removed by the scrub |
| Footer | `docs/brand/symbol.svg`, `<sub>Команда {{TEAM}}, {{HACKATHON}}, {{YEAR}}.</sub>` | Add model licence attributions when a licence requires them |

Delete a section rather than leave it hollow; delete its anchor badge with it.

### Hero screenshot

- A real run on demo data, the screen where the promise is visible, not a landing page or a mock.
- One window width for every image in the repo (default 1440 px at 2× scale); same theme as the
  wordmark default; no personal data or keys. Rules for files: `docs/images/README.md`.
- The `alt` describes what is on screen for someone who cannot see it; the `<sub>` caption names the
  data and what the system did in that run.

## Final check

Run each; the README is done when all pass.

1. `grep -rn "{{" README.md docs/` prints nothing.
2. `node .claude/skills/docs-writing/check-links.mjs README.md docs` prints nothing: every relative
   link, image and `#anchor` resolves.
3. Every shields URL renders (open each once) and its `alt` repeats the badge text.
4. Every figure equals the latest output of its command; the reproduce command runs offline.
5. The two-minute steps pass on the live stand and match `docs/for-jury.md` and the e2e test.
6. GitHub preview of the branch: mermaid renders, the wordmark switches in dark theme, the
   `<details>` blocks open, tables do not overflow.
7. The scrub block holds only team text, and nothing outside it mentions agents or `context/`.
