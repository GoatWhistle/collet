# Backend rules

The backend is owned by its stream. These rules are the minimum every backend change follows; the
repo-wide rules in the [root `AGENTS.md`](../AGENTS.md) apply too.

## Code style

- No comments at all: no line or block comments, no docstrings, none in configs, migrations, Dockerfiles
  or YAML. Exceptions: shebang, `# noqa: <code>` and `# type: ignore[<code>]` with a reason. Anything
  non-obvious goes to `docs/design-decisions.md` or an ADR in `docs/adr/`.
- All imports at the top of the module. No imports inside functions, methods or classes, no
  import-time tricks to dodge cycles: fix the dependency direction instead.
- Everything in code is English: identifiers, module names, log messages, exception messages, API error
  codes, test names, config keys, enum values. Russian lives only in localization dictionaries and
  message catalogs (for example `locales/ru/*.json` or a `messages_ru` resource), never inline in code.
- The API returns error codes, not phrases: `{"code": "<snake_case>", "message": "<english>"}`. The
  frontend maps `code` to its dictionaries; `message` is for logs and developers.
- Type hints everywhere; no `Any` without a reason in `docs/design-decisions.md`.
- A module over 250 lines is split by responsibility. No `utils`, `helpers`, `common`, `misc` modules.

## Contract with the frontend

- OpenAPI is generated from the code and served at `/openapi.json`; it is never written by hand. The
  frontend regenerates its types with `npm run api:types`.
- Health endpoint `GET /api/health` for compose healthchecks.
- A breaking change ships as: frontend understands both shapes → backend switches → old shape removed.
- Permissions and hidden data are enforced here; the frontend never receives what it must not show.

## Behaviour

- Every replaceable implementation (LLM, external API, storage, queue) sits behind a port; the main
  scenario has a deterministic fallback and runs without keys and without network.
- Secrets come only from environment variables; `.env.example` documents every variable with a safe
  placeholder. The stand starts with no `.env` at all.
- Tests never hit paid APIs or the network. Paid or slow runs are explicit manual commands.
- Demo data is synthetic and seeded by one command into the real database, never held in code.
- **No stubs.** Every endpoint the frontend calls runs real logic over real storage: no hardcoded
  or canned responses, no `if settings.mock` branches, no in-memory fake repositories, no
  `NotImplemented` behind a 200. The deterministic fallback of a port computes its answer from the
  input (rules, templates, retrieval over stored data); it never returns a fixed answer. An
  endpoint that is not ready is absent from OpenAPI or answers an honest error code. Fakes and
  fixtures live only in `tests/`.

## Defaults when nothing else is decided

Python 3.12+, FastAPI + Pydantic, uv, PostgreSQL 16 with Alembic migrations as a one-shot compose
service, ruff (line length 100) + ruff format + mypy strict + pytest. Checks before a PR in one line:
`uv run ruff check . && uv run ruff format --check . && uv run mypy . && uv run pytest`.
