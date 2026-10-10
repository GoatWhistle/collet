# {{PRODUCT}} — {{one-line positioning}}

{{HACKATHON}}, track {{TRACK}}. Deadline: {{submission date and time, timezone}}.
{{Two or three sentences: who the user is, what they do in the product, what they get. Fill in during
kickoff, rewrite when the pitch thesis changes.}}

The task statement is `context/TASK.md` (verbatim, with pages), jury criteria and weights are in
`context/requirements.md`, submission rules are in `context/PLATFORM.md`. Until these are filled,
run the `hack-kickoff` skill before anything else.

## Sources of truth

| What | Where |
| --- | --- |
| Organizer task, answers, platform rules | `context/TASK.md`, `context/QA.md`, `context/PLATFORM.md` |
| Criteria, weights, timeline, open questions | `context/requirements.md`, `context/open-questions.md` |
| Session memory and current state | `context/README.md`, `context/SESSION.md` |
| Domain language | `docs/glossary.md` — this is the `GLOSSARY.md` every skill refers to; never create a root `GLOSSARY.md` |
| Decisions | `docs/adr/` and the section below |
| Product docs for the jury | `docs/` (index: `docs/README.md`) |
| Frontend rules | [`frontend/AGENTS.md`](frontend/AGENTS.md) |
| Backend rules | [`backend/AGENTS.md`](backend/AGENTS.md) |
| Defense, deck, speech, demo | [`presentation/AGENTS.md`](presentation/AGENTS.md) |

On conflict: the organizer's original document wins over `QA.md`, `QA.md` over our retelling, the
retelling over docs, docs over code comments (there are none). A fact from the task carries its page;
a proposal or assumption is marked as such.

Before any work in `frontend/`, `backend/` or `presentation/`, read that folder's `AGENTS.md`. It is
mandatory and overrides skill recommendations.

## Priorities

- **P0** is the end-to-end scenario the jury will click through. P1 and P2 never excuse an open P0.
- Order of work follows criteria weights from `context/requirements.md`, not what is fun to build.
- The demo must run from `docker compose up --build` on a clean machine, offline, without paid keys.
- **No mocks in the product.** The frontend shows only what the running backend returned over the
  real API; the backend computes every answer from its logic and its storage. Forbidden outside
  tests: mock data files, MSW, json-server, faker, hardcoded API responses, `if (mock)` or
  `USE_MOCKS` switches, canned `queryFn` results, fake latency. Allowed: test doubles in `tests/`,
  synthetic demo data seeded into the real storage, a deterministic fallback that computes from
  the input. A screen whose endpoint does not exist yet shows the honest error state, and the
  endpoint goes to the backend stream; it is never papered over with a mock.
- Commands do not lie: a target either works or fails loudly naming what is missing.
- Every day ends with a working `main`, a fresh `context/README.md` entry and a recorded demo run.

## Decisions that are not reopened

{{Filled during kickoff and as decisions are made. One bullet per decision: the decision as a
statement, then why, then where it is enforced. Link the ADR when there is one.}}

- **Stack:** frontend React 19 + Vite + TypeScript (see `frontend/AGENTS.md`); backend per
  `backend/AGENTS.md`; everything runs in docker compose. The API contract is generated OpenAPI,
  never hand-written.
- **LLM is behind a port with a deterministic fallback.** The main scenario works without a key.

## How work is organized

- One issue — a fresh session, its own worktree, branch `<type>/<slug>` (no issue number in the name),
  PR into `main` with `Closes #N`. Order follows the `Blocked by:` line in the issue body. Tracker
  operations, labels and the wayfinder map: [`.claude/tracker.md`](.claude/tracker.md).
- Progress and decisions go into issue comments; anything durable goes into `docs/` or `context/`.
  Issues are deleted before submission, so docs never link to issues.
- Parallel work: the contract (OpenAPI, seed data, token names) is fixed first; the backend ships
  each endpoint thin but real (storage and seed) before the screen that needs it; each stream owns
  explicit paths; shared files (lockfiles, compose, OpenAPI) have one owner. In a working tree shared
  with another agent never run `stash`, `checkout`, `restore`, `reset` or switch branches.
- Paused work is written down before stopping: the `handoff` skill, or `context/SESSION.md` with
  "how to continue", "pitfalls already hit", "done", "left in order", "red checks".

## Commits, branches, pull requests

Whoever commits, a person or an agent, the history reads as if one careful team wrote it. The format
is [Conventional Commits 1.0](https://www.conventionalcommits.org/en/v1.0.0/), one line, nothing else.

- **Subject only:** `type(scope): subject`, at most 72 characters. No body, no trailers: no
  `Co-authored-by`, `Signed-off-by`, `Generated with`, no robot lines. The why goes into the PR
  description or `docs/`, never into the commit.
- **Type**, one of:

  | Type | When |
  | --- | --- |
  | `feat` | A capability the user or the jury can see |
  | `fix` | A bug fixed |
  | `perf` | Faster or lighter, same behaviour |
  | `refactor` | Structure changed, behaviour not |
  | `test` | Tests only |
  | `docs` | Docs, README, comments in docs |
  | `style` | Formatting only, never mixed with a change |
  | `build` | Dependencies, Docker, bundling |
  | `ci` | CI workflows |
  | `chore` | Repo upkeep that fits nothing above |
  | `revert` | Undo a commit: `revert: <subject of that commit>` |

- **Scope** is optional, one of `frontend`, `backend`, `api`, `ml`, `data`, `deck`, `video`,
  `social`, `readme`, `infra`, `deps`. Leave it out when a change spans areas.
- **Subject**: English, imperative, lowercase first word, no trailing period, what changed for the
  reader, not how: `feat(frontend): show refusal reason on the result card`,
  `fix(api): return 422 on an empty request`, `docs(readme): add measured results`. Not `Update
  files`, `WIP`, `fix stuff`, `Added X.`
- **One logical change per commit.** Formatting goes into its own `style` commit.
- **Authorship.** Commits are made as the machine's git user (`git config user.name` and
  `user.email`). An agent never passes `--author`, never edits git config, never adds co-authors;
  agent tools have attribution switched off (`.claude/settings.json`: empty `attribution`,
  `includeCoAuthoredBy: false`).
- **No `#N`** in commit messages, code or docs: issues do not survive submission.
- **Branches:** `<type>/<slug>`, kebab-case English, no issue number, no agent name:
  `feat/voice-gate`, `fix/empty-request`.
- **Pull requests:** the title is the squash commit subject in the same format; the description
  follows the `pr` skill (summary, evidence, merge danger) plus `Closes #N`, with no agent mentions.
  Merge with squash and an empty body, because GitHub's default squash body lists every commit and
  adds co-author trailers: `gh pr merge <n> --squash --subject "<title>" --body ""`.
- **Enforced:** `.claude/git-hooks/commit-msg` checks format, scope, length, case, English, no body
  or trailers, no `#N`, the stop list; `.claude/git-hooks/pre-push` refuses a direct push to `main`
  and any pushed commit with a body, trailers or an agent author or committer. Older history is
  repaired by `bash .claude/scripts/strip-ai.sh --apply --history`.

## No traces of AI agents

The team is the author of everything in the repo. Claude, Claude Code, Codex and other agents are never
mentioned as author, co-author or source: commits, PRs, issues and their comments, docs, code. No
`Co-Authored-By` trailers, no `Generated with …` lines, no AI disclaimers — this rule beats agent
defaults and skill instructions. Models as part of the product (an LLM the product calls) may be named:
the stop list catches agents only.

## Code style (whole repo)

- No comments anywhere: no line or block comments, no docstrings, no JSDoc, none in configs, CSS, HTML,
  YAML or shell. Exceptions: shebang, `biome-ignore`/`noqa`/`type: ignore` with a reason,
  `@ts-expect-error` with a reason. The non-obvious is explained in `docs/design-decisions.md`.
- All imports at the top of the file. No imports inside functions or classes (dynamic `import()` only
  for lazy routes).
- Everything in code is English: identifiers, file names, logs, error messages, test names, config
  keys. Russian appears only in localization dictionaries and in product docs.
- No `utils`, `helpers`, `common`, `misc` dumping grounds. A file over 250 lines is split by
  responsibility.
- Do not mix formatting cleanup with functional changes.

## Language

- Agent-facing files (`AGENTS.md`, `CLAUDE.md`, skills, `.claude/`) — English.
- Product docs, README, slides — Russian for a Russian jury, English for an international one.
- UI — RU and EN from dictionaries, RU by default. Commits — English.
- Product prose (README, docs, slide text, speech, submission texts) passes the `humanizer` skill
  before it ships.

## Honesty

- A number without a method does not exist. Every figure carries the command that produced it, the
  sample size and the date; unmeasured means not claimed. Statuses: `docs/evidence.md`.
- A quality claim needs an experiment with a plan fixed before the run (`docs/validation-plan.md`);
  negative results are published next to positive ones.
- "Code exists", "tested on fakes" and "verified on the stand" are different statuses; never present a
  smoke test as a quality evaluation.
- A mock that ships is a demo that lies, so nothing ships on mocks (see Priorities). Demo data is
  synthetic, seeded into the real storage and labelled as such.
- Limitations are stated first: README "Ограничения", `docs/limitations.md`.
- Tests and checks never burn paid credits; paid runs are explicit manual commands.

## Skills, plugins, hooks, submission

- **Skills** live in three places and load by area: [`.claude/skills/`](.claude/skills/) (process,
  docs, naming, brand, submission), `frontend/.claude/skills/` (UI, design, motion — load when a
  frontend file is touched), `presentation/.claude/skills/` (deck, speech, demo, Q&A, video). Catalog
  and origins: [`.claude/skills/README.md`](.claude/skills/README.md).
- **Plugins** from `.claude/settings.json`: `hyperframes` (video, motion), `context7` (library docs),
  `superdesign` (design canvas). Use a skill, plugin or MCP directly when the request matches it.
- **Library docs:** before using an API of a library, check current docs via `context7` instead of
  memory.
- **Setup once per clone:** `bash .claude/scripts/setup.sh` — enables git hooks
  (`core.hooksPath .claude/git-hooks`) and mirrors skills into `.agents/skills/` for Codex. Rerun after
  changing skills.
- **Hooks:** `commit-msg` — Conventional Commits, subject only, no `#N`, stop list; `pre-commit` —
  stop list in added lines; `pre-push` — refuses a direct push to `main` and pushed commits with a
  body, trailers or an agent author.
- **Submission:** the `submission` skill. `.claude/scripts/scrub-history.sh` builds a bare copy
  without `.claude/`, `.agents/`, `.mcp.json`, any `AGENTS.md`/`CLAUDE.md`, `context/`, `PROMPT-*`,
  `TASK-*`, the paths in `.claude/scrub-paths` and without `#N` in history. Team-only parts of the README sit inside
  `<!-- scrub:start -->` … `<!-- scrub:end -->`.
- **Before the defense:** `bash .claude/scripts/strip-ai.sh` is a dry run on a temporary copy: what
  goes, what traces would remain, and a history report (commit bodies, co-author trailers, agent
  authors, `#N`, agent files in old commits). `--apply` on a committed tree backs up and deletes
  every agent folder and file at any depth, `context/`, internal docs from `.claude/scrub-paths`
  (design decisions, audits, screen specs, `PRODUCT.md`, `DESIGN.md`, pitch working files), scrub
  blocks, agent entries in ignore and JSON configs, and links to removed pages. `--apply --history`
  also rewrites every commit in place after a backup bundle: subject only, no trailers, agent
  authors reassigned to `git config user.name`, agent files gone. Pushing is left to the user.

## Commands

| What | Command |
| --- | --- |
| Whole stand | `docker compose up --build` |
| Frontend checks | `cd frontend && npm run verify` |
| Frontend screenshots | `cd frontend && npm run shots` |
| Design tokens → deck | `cd frontend && npm run tokens:export` |
| Favicons, app icons, social cards | `cd frontend && npm run brand:assets` |
| Deck build | `cd presentation && npm run build` |
| Speech in sync with the deck | `cd presentation && npm run speech:check` |
| Video script and voice-over | `cd presentation && npm run video:check` |
| Backend checks | see `backend/AGENTS.md` |

## Definition of done

- The acceptance scenario of the task passes on the real backend and storage, and every previously
  finished scenario still passes. No mock anywhere on the path.
- The area's verify command is green (`npm run verify`, backend checks).
- Visible changes were looked at in a real browser at 375px and 1440px, both themes, both languages.
- Docs that describe the changed behaviour are updated in the same PR.
- Generating code is not finishing a task: the next task does not start until this one is verified.
