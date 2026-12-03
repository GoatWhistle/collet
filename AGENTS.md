# {{PRODUCT}} — {{one-line positioning}}

{{HACKATHON}}, track {{TRACK}}. Deadline: {{date, time, timezone}}.
{{User, product action and observable benefit. Fill during hackathon kickoff.}}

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
- The current template has frontend, backend and `speech` Compose services (the last one: GigaAM
  recognition, Piper voices) described in `RUNNING.md`. The backend has
  LLM/embedding ports with Claude Agent SDK and Codex SDK adapters, a decision-model port with a
  System One HTTP adapter and a lexical fallback, a streaming chat (`ChatModel` port with an
  offline `demo` and an OpenAI-compatible adapter, SSE at `POST /api/v1/chat/stream`) and an
  OpenAI-compatible speech-to-text proxy, wired in `main.py`; no database or migrations yet. The
  frontend ships the reusable chat kit (`features/chat`, `entities/chat`, `shared/ui` Markdown with
  math, SVG and chart blocks, `shared/audio`) on `/chat`. Add the rest when implementing the
  project; document only commands that exist.
- The completed product runs through Compose, with synthetic data seeded into real storage and a
  main scenario that works without paid keys. An LLM lives behind a port with a deterministic fallback.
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
- Imports go at the top; dynamic imports are for lazy routes. Split files above 250 lines by
  responsibility. Use named modules rather than utils/helpers/common/misc dumping grounds.
- Write first-party skills, agent instructions and engineering runbooks in English. Preserve organizer originals and direct user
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
- Manual skills are invoked explicitly; overlapping vendor workflows stay manual. Codex's policy
  metadata and Claude's frontmatter carry the same invocation choice. Load only relevant skills.
- For a library API, use current official docs through an available docs tool or primary sources.
  Configured optional plugins and MCP services are described in `.claude/settings.json` and `.mcp.json`.

## Submission and verification

- At submission, remove `skills/`, agent files and the presentation working files by hand.
  `README.md`, `RUNNING.md` and `assets/` are preserved.
- Tests exist only for the backend HTTP API: requests to `/api/v1` endpoints through the app or
  the running stand, in `backend/tests/api/`, run with `uv run pytest`. Add `pytest` and `httpx`
  with `uv add --dev` for the first one. No unit tests of domain, use case, repository or adapter
  code.
- The frontend has no tests and no scripted browser runs: no Playwright journeys, clicks or form
  fills. Beyond `npm run verify`, the agent renders PNGs with `npm run shots`, may run the phone
  audit `skills/mobile-adapt/phone-audit.mjs` and inspects the PNGs visually. A person walks the
  journey by hand. These two rules override any skill, runbook or workflow that asks for other
  tests or browser automation.
- Frontend verification: `cd frontend && npm run verify` runs rules, typecheck, lint and build.
  Deck: `cd presentation && npm run build`. Backend: `cd backend && uv run ruff check . && uv run mypy .`
  plus the API tests.
- Verify the changed scenario on the running stand and update its docs. Backend: call the changed
  endpoints or run the API tests. Frontend: capture 375px/1440px (both themes and languages when
  requested), look at every PNG and give the person a short hand-check list: route, actions,
  failure and retry to trigger, expected result. Report which checks actually ran and remaining
  limitations.
