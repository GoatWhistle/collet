# CNC Route Planner — multi-agent machining route from a STEP model

Hackathon for 1st and 2nd year students, 4–6 December 2026, case «Мультиагентная система для
станков с ЧПУ» (`data/brief/`). Deadline: the version is submitted by the end of 5 December
2026 (exact time per organizers, not recorded); defense on 6 December runs the submitted version
on a new part, then on a condition change.
A process engineer uploads a STEP model, A02 requirements and an A03 task; six agents return a
route across CNC machines with operation, control and sketch cards, a failure forecast and
questions, and rebuild the route when machine availability changes.

## Start a session

1. Read the area's `AGENTS.md` before touching `frontend/`, `backend/` or `presentation/`.
2. Use the skills required by the task, from canonical `skills/<name>/`. Load supporting references
   only when their branch applies. Skill recommendations yield to project rules and user instructions.
3. For a new hackathon or a changed organizer brief, agree requirements, criteria and the P0
   route with the user. Ask the user for one or two real product references, derive the visual
   system from them in `frontend/DESIGN.md` and get
   the user's approval before applying it. Use `frontend-delivery` for each product journey,
   including implementation, phone support and the evidence for jury materials.
   Template maintenance and ordinary edits can proceed while missing facts are recorded.

## Sources of truth

| What | Where and when to read |
|---|---|
| Product overview, running and checks | `README.md`, `RUNNING.md` |
| Brand and README graphics | `assets/` |
| UI / backend / defense rules | `frontend/AGENTS.md` / `backend/AGENTS.md` / `presentation/AGENTS.md` |

On conflict, organizer originals win over derived notes and product docs. A newer official source
supersedes an older answer; cite source, date and page. Label assumptions.

## Priorities and architecture

- P0 is the scenario the jury will use. Order work by criteria weights; finish P0 before P1/P2.
- Frontend: React, Vite and TypeScript. Backend: Clean Architecture under
  `src/app/{domain,usecase,repository,adapter,controller}`, wired in `main.py`. Outer layers depend
  on domain/usecase interfaces. Read the backend topic documents before implementation.
- What the starter already implements lives in `RUNNING.md` (services, endpoints, settings) and
  `backend/AGENTS.md` (ports and adapters). Keep those current instead of restating them here.
  Add the rest when implementing the project; document only commands that exist.
- The completed product runs through Compose, with synthetic data seeded into real storage and a
  main scenario that works without paid keys. Every external provider (LLM, speech, decision
  model) lives behind a port; `backend/AGENTS.md` owns the fallback rule.
- Product screens consume real API responses. Missing endpoints show an honest error state.
  No test doubles; synthetic seed data and fallback logic compute through real code.
- Every number has a method, sample size, date and evidence. Distinguish implemented and
  verified on the stand. Fix evaluation plans before runs; publish negative results and limitations.
- Paid checks require an explicit manual request. Commands work or fail clearly naming the missing part.

## Work and memory

- An ordinary task may be done directly on its feature branch. Use `<type>/<slug>` without issue
  numbers or agent names. Reuse the user's chosen branch.
- Use GitHub Issues when the user requests tickets or an issue queue. See `.claude/tracker.md` for
  MCP, authenticated CLI and local-plan options. Missing GitHub credentials do not block local work.
- Parallel work requires explicit path ownership and agreed API, seed and token contracts. Each
  worker uses its own worktree. Shared files have one owner; avoid destructive Git operations in a
  tree another worker is using.
- Durable product facts go in `README.md` or `RUNNING.md`, design decisions in `frontend/DESIGN.md`
  and `frontend/PRODUCT.md`. Plans, specs and audit findings stay in the session reply, the issue
  or the PR. Generated local files (screenshots, previews) go to ignored paths such as `.local/`.

## Commits and code

- Conventional Commits: `type(scope): subject`, English, imperative, lowercase subject, at most
  72 characters. Subject only: no body, trailers or issue numbers. One logical change per commit.
  Types: feat, fix, perf, refactor, test, docs, style, build, ci, chore, revert.
  Scopes: frontend, backend, api, ml, data, deck, video, social, readme, infra, deps; optional.
- Use the configured human Git identity. Preserve author configuration. Describe reasoning in
  product docs or the PR. PR titles follow commit format; issue closing references belong only in
  issue/PR text. Squash with an empty body.
- Agent names and generated-by signatures stay out of product files, commits and PRs. Models used
  by the product may be named as product dependencies. Internal tooling documents may name agents.
- Code and config identifiers, paths and logs are English. Product copy uses dictionaries.
  Write code without comments/docstrings; explain non-obvious behavior in the PR description.
  Exceptions: shebangs and required suppression directives with a reason.
- Imports go at the top; dynamic imports are for lazy frontend routes and for optional backend
  dependency groups inside their factory in `main.py`. Split files above 250 lines by
  responsibility. Use named modules: no `utils`, `helpers`, `common`, `lib`, `misc` or `core`
  folders.
- Write first-party skills, agent instructions, engineering runbooks, issues and PRs in English.
  Preserve organizer originals and direct user
  quotes in their original language. The user and event determine the language of the UI,
  product README, jury documents, slides and handouts. The starter UI supports RU and EN, with
  RU as fallback.

## Skills and setup

- `skills/` is the source for both agents. `.claude/skills/<name>` and `.agents/skills/<name>` are
  relative symlinks. Resolve resources from the canonical source, not an alias. Catalog: `skills/README.md`.
- Frontend skill commands run in `frontend/`, defense commands in `presentation/`, unless specified.
  Repository paths are relative to its root; resources inside a skill are relative to that skill.
- After adding/removing/renaming a skill, create or delete its relative symlinks
  `../../skills/<name>` in `.claude/skills/` and `.agents/skills/` by hand.
- Manual skills are invoked explicitly. Codex's policy metadata and Claude's frontmatter carry
  the same invocation choice. Where a vendored skill overlaps an own skill, the area `AGENTS.md`
  names which one runs, and each vendored `SKILL.md` starts with the project overrides it must
  follow. Load only relevant skills.
- For a library API, use current official docs through an available docs tool or primary sources.
  Configured optional plugins and MCP services are described in `.claude/settings.json` and `.mcp.json`.

## Submission and verification

- At submission, remove `skills/`, agent files and the presentation working files by hand.
  `README.md`, `RUNNING.md` and `assets/` are preserved.
- Tests exist only for the backend HTTP API: requests to `/api/v1` endpoints through the app or
  the running stand, in `backend/tests/api/`, run with `uv run pytest`. Add `pytest` with
  `uv add --dev pytest` for the first one; `httpx` is already a dependency. No unit tests of domain, use case, repository or adapter
  code. The one exception: a skill may ship `node --test` tests of its own tooling (for example
  `skills/mobile-adapt/phone-audit.test.mjs`); they test the tool, never product code.
- The frontend has no tests and no scripted browser runs: no Playwright journeys, clicks or form
  fills. Beyond `npm run verify`, the agent renders PNGs with `npm run shots`, may run the phone
  audit `skills/mobile-adapt/phone-audit.mjs` and inspects the PNGs visually. A person walks the
  journey by hand. These two rules override any skill, runbook or workflow that asks for other
  tests or browser automation.
- Verification commands for frontend, backend and deck live in `RUNNING.md` («Verify the
  frontend», «Backend and presentation checks»), plus the backend API tests.
- Verify the changed scenario on the running stand and update its docs. Backend: call the changed
  endpoints or run the API tests. Frontend: capture 375px/1440px with `npm run shots` (light theme and
  RU by default; both themes and languages when requested), look at every PNG and give the person a short hand-check list: route, actions,
  failure and retry to trigger, expected result. Report which checks actually ran and remaining
  limitations.
