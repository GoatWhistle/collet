# Backend rules

Read this file before backend work. The [root instructions](../AGENTS.md) also apply, including
code style, language, file limits and the requirement to use real logic and storage.

## Read by task

| Before | Read |
| --- | --- |
| Any backend implementation or refactor | [ARCHITECTURE.md](ARCHITECTURE.md): layers, imports, ports and composition |
| Changing routes, schemas, errors or authentication | [API.md](API.md): HTTP contracts and permission handling |
| Changing persistence, migrations, transactions or seed data | [DATABASE.md](DATABASE.md): storage and concurrency |
| Adding or changing tests, or reporting validation | [TESTING.md](TESTING.md): test scope and checks |

Read every matching document when a task spans several areas. These four files are internal working
instructions removed at submission. Product documentation lives in `docs/` and describes the
implemented system; product files must not link to these internal instructions.

## Architecture contract

- Use `src/app/{domain,usecase,repository,adapter,controller}` and a `main.py` composition root.
  `app` is the template's default package name. If renamed during kickoff, update paths, imports,
  startup commands and package configuration together.
- `domain` owns business rules; `usecase` owns use cases and ports. Neither imports framework,
  persistence or provider code. `repository` implements storage ports (`repository/postgres/`),
  `adapter` implements external providers, `controller` owns HTTP. These three never import each
  other.
- Supply dependencies through use case constructors. Concrete implementations are selected at
  startup in `main.py`; controllers call use cases rather than storage or provider SDKs.
- Type hints are required. Explain any necessary `Any` in `docs/design-decisions.md`.
- External providers have a deterministic implementation for the main offline scenario. It computes
  from the input and real stored data. Missing implementations produce an honest error.
- Secrets come from environment variables, with safe defaults in `.env.example`. The stand starts
  without `.env` and releases resources at shutdown.

## Default stack

Unless the task or an explicit project decision chooses otherwise: Python 3.12+, FastAPI,
Pydantic at the HTTP/configuration edge, uv, PostgreSQL 16 and Alembic. Run migrations as a one-shot
Compose service before the backend starts. Use Ruff with line length 100, mypy strict and pytest.

The template contains backend instructions, `pyproject.toml` with `uv.lock`, the `LanguageModel`
and `Embeddings` ports in `usecase/interface.py` with their types in `domain/inference.py`, and
`adapter/llm/claude_agent.py` and `adapter/llm/codex_agent.py` implementing `LanguageModel` through
`claude-agent-sdk` and `openai-codex`. The `DecisionModel` port (types in `domain/decision.py`)
covers typed-decision models: `adapter/decision/system_one.py` speaks the `/v1/systemone` contract
of TypeSafe Jev, `laya-serve` and the OpenJev decider; `adapter/decision/lexical.py` is the offline
fallback. Other implementations go to `adapter/llm/`, `adapter/embeddings/` and
`adapter/decision/`; empty layer folders keep `.gitkeep`.
When bootstrapping a project, add `main.py`, migrations, Docker service and real first scenario
together. Remove a folder's `.gitkeep` when it gains source files. Follow
the dependency rules from the first implementation; validation commands apply once those tools
and files exist.
