# Project context

Memory between sessions: what the organizers gave us, what the user decided, and where the project
stands now. Read this file first in every new session; it routes to everything else.

This folder is scrubbed from history at submission. Nothing here is product documentation, and no
file in `docs/` or the README links into it.

## Quick entry

Newest first. One entry per topic: when a topic moves on, rewrite its entry instead of adding a second
one. Every entry ends with the evidence that backs it.

Format: `**Topic — YYYY-MM-DD [approved | implemented | verified]:** what is true now, in one to three
sentences, with numbers → evidence link`.

- `approved` — the user or the team decided it; nothing built yet.
- `implemented` — code exists and its tests pass; not walked on the running stand.
- `verified` — walked on the running stand or proved by a named check; the evidence says which.

**{{Topic}} — {{YYYY-MM-DD}} [{{status}}]:** {{What is true now.}} → {{link to report, test, screenshot or commit}}

**Task alignment — {{YYYY-MM-DD}} [verified]:** {{Re-read the task PDF against the code: which
mandatory items are covered on the stand, which only in code, which are open.}} →
[requirements-map](../docs/requirements-map.md)

## Where to look

| Task | File |
|---|---|
| Read the task statement verbatim, with pages | [TASK.md](TASK.md) |
| Check what the organizers answered | [QA.md](QA.md) |
| Check what the submission platform requires | [PLATFORM.md](PLATFORM.md) |
| See requirements, jury criteria and weights, timeline, bonuses | [requirements.md](requirements.md) |
| See what is still unknown and blocks a decision | [open-questions.md](open-questions.md) |
| Continue the work: user instructions, current state, next steps | [SESSION.md](SESSION.md) |
| Find an original file and its checksum | [sources/README.md](sources/README.md) |

## How to maintain it

- A fact from the task carries its source page: `[с. N]` in Russian files, `[p. N]` in English ones.
- A proposal or an assumption is marked as such; it never reads like an organizer requirement.
- On conflict the original PDF wins over `QA.md`, `QA.md` wins over our retelling. When a retelling
  disagrees with the PDF, fix the retelling and log the ambiguity in `open-questions.md`.
- Answers move into the file they belong to; this file keeps only the current status and the next step.
- Statuses do not inflate: `implemented` becomes `verified` only with a named run or check.
- Re-align with the task at least once a day and before submission; the dated entry above records it.
- Stale entries are deleted, not kept as history: git has the history.
