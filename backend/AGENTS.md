# Backend rules

Read this file before backend work. The [root instructions](../AGENTS.md) also apply: code style,
language, file limits, tests, verification and what is removed at submission.

## Read by task

| Before | Read |
| --- | --- |
| Any backend implementation or refactor | [ARCHITECTURE.md](ARCHITECTURE.md): layers, imports, ports and composition |
| Changing routes, schemas, errors or authentication | [API.md](API.md): HTTP contracts and permission handling |
| Changing persistence, repositories, migrations, transactions or seed data | [DATABASE.md](DATABASE.md): storage choice, SQL repositories, Unit of Work, seed |

Read every matching document when a task spans several areas. Product files (`README.md`,
`RUNNING.md`) never link to these internal instructions.

## Architecture contract

- Layers, their imports and where new code goes: [ARCHITECTURE.md](ARCHITECTURE.md). `app` is the
  template's default package name. If renamed during kickoff, update paths, imports, startup
  commands and package configuration together.
- Supply dependencies through use case constructors. Concrete implementations are selected at
  startup in `main.py`; controllers call use cases rather than storage or provider SDKs.
- Type hints are required. Explain any necessary `Any` in the PR description.
- Pydantic only for HTTP schemas in `controller/`; standard `dataclasses` everywhere else.
- Secrets come from environment variables, with safe defaults in `.env.example`. The stand starts
  without `.env` and releases resources at shutdown.

## Providers and fallback

This section is the one rule for external providers.

- Each provider sits behind a port in `usecase/interface.py` and is selected by a setting.
- A local implementation is allowed only when it computes the result from the input and stored
  data through real code, like `adapter/decision/lexical.py`. Canned or scripted replies are not
  an implementation.
- Without a configured implementation the factory returns `None`, and the use case raises a
  `<Capability>Unavailable` domain error mapped to 503 in `controller/errors.py`, as chat
  (`chat_unavailable`) and speech (`speech_unavailable`) do. The frontend shows its localized
  error with retry.
- Optional provider SDKs form a dependency group and are imported inside their factory in
  `main.py`, so the image builds without them.

## Default stack

Unless the task or an explicit project decision chooses otherwise: Python 3.12+, FastAPI, uv, Ruff
with line length 100 and mypy strict. Persistence is owned by [DATABASE.md](DATABASE.md).

## What the starter ships

Ports in `usecase/interface.py`, with domain types and their implementations:

| Port | Domain types | Implementations | Setting |
| --- | --- | --- | --- |
| `ChatModel` | `domain/chat.py` | `adapter/chat/openai_chat.py`; none by default | `CHAT_MODEL` |
| `SpeechRecognizer` | `domain/speech.py` | `adapter/speech/openai_transcriber.py`; none without `SPEECH_URL` | `SPEECH_*` |
| `DecisionModel` | `domain/decision.py` | `adapter/decision/lexical.py` (local), `adapter/decision/system_one.py` (`/v1/systemone` contract of TypeSafe Jev, `laya-serve`, OpenJev) | `DECISION_MODEL*` |
| `LanguageModel` | `domain/inference.py` | `adapter/llm/claude_agent.py`, `adapter/llm/codex_agent.py` (`llm` dependency group) | `LANGUAGE_MODEL` |
| `Embeddings` | `domain/inference.py` | none yet; add to `adapter/embeddings/` | none |
| `Logger` | event name and `LogValue` fields | `adapter/log/stdlib.py` over `logging` | none |

Use cases: `usecase/chat.py` (`StreamReply`, prompt in `usecase/chat_prompt.py`) and
`usecase/speech.py` (`SpeechRecognition`). `DecisionModel` and `LanguageModel` are built in
`main.py` but no use case reads them yet. Domain errors live in `domain/errors.py`. Modules outside
`adapter/log/`, `main.py` included, do not import `logging`.

Settings are parsed in `settings.py`; the user-facing list with defaults is in `RUNNING.md`.

## Composition

`main.py` exposes `create_app()` (run as `uvicorn app.main:create_app --factory`). It reads
`Settings`, builds a `StdlibLogger` for `ErrorHandlers` and, in the lifespan, `Providers`, kept on
`app.state.providers` and closed at shutdown. Each use case is built there from `Providers` and
stored on `app.state` (`stream_reply`, `speech_recognition`); its router reads it through a
`Depends` function. A new implementation gets a `build_<capability>` factory next to
`build_chat_model`.

`controller/errors.py` owns the error envelope and `STATUS_BY_ERROR`. `controller/router.py` holds
`api_router_v1` with the `/api/v1` prefix; feature routers carry no prefix and are included there,
and `main.py` mounts only `api_router_v1`. `controller/health/` is the Compose healthcheck.

`docker-bake.hcl` builds `backend/Dockerfile`; the `backend` Compose service only runs the built
image. `claude-agent-sdk` and `openai-codex` form the `llm` dependency group: installed by default
locally, in the image only with `LLM=true` (`LLM=true docker buildx bake`). Add new dependencies
with `uv add`; the Dockerfile installs strictly from `uv.lock`. When bootstrapping a project, add
migrations, the storage service and the real first scenario together.
