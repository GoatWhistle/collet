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
  data through real code, like `adapter/ml/sklearn_forecast.py`. Canned or scripted replies are
  not an implementation.
- Without a configured implementation the factory returns `None`, and the use case raises a
  `<Capability>Unavailable` domain error mapped to 503 in `controller/errors.py`, as a missing
  seed (`reference_not_seeded`) and an untrained model (`forecast_not_trained`) do. The frontend
  shows its localized error with retry.
- Optional provider SDKs form a dependency group and are imported inside their factory in
  `main.py`, so the image builds without them.

## Default stack

Unless the task or an explicit project decision chooses otherwise: Python 3.12+, FastAPI, uv, Ruff
with line length 100 and mypy strict. Persistence is owned by [DATABASE.md](DATABASE.md).

## What the project ships

Ports in `usecase/interface.py` and their implementations:

| Port | Implementation | Purpose |
| --- | --- | --- |
| `StepModelReader` | `adapter/step/reader.py` (own ISO 10303-21 parser) | Planes, cylinders, outlines and box of a STEP model |
| `CaseFileReader` | `adapter/casefiles/reader.py` (`CaseFiles`) | A02 to A10 CSV, A03 and A04 DOCX |
| `CaseLibrary` | `adapter/casefiles/library.py` (`FolderCaseLibrary`) | Demo parts in `DATA_DIR/parts` |
| `ForecastTrainer` | `adapter/ml/sklearn_forecast.py` | Logistic regression and the vibration baseline |
| `DocumentRenderer` | `adapter/office/renderer.py` | DOCX, XLSX, PDF and ZIP of a run |
| `UnitOfWork` with `ReferenceRepository`, `MachineDataRepository`, `ForecastModelRepository`, `RunRepository`, `BriefingRepository` | `repository/postgres/` | psycopg 3 with SQL constants |
| `LanguageModel` | `adapter/llm/claude_agent.py`, `adapter/llm/codex_agent.py` (`llm` group) | Route briefing on request; the six pipeline agents never call it |
| `Logger` | `adapter/log/stdlib.py` | Structured events over `logging` |

Use cases: `usecase/pipeline.py` (`RunPipeline` runs the six agents in `usecase/agents/` with the
route and transitions loop that repeats until every assignment passes), `usecase/runs.py`
(`RunQueries`,
`RerunPipeline`, `StartDemoRun`, `PartGeometry`), `usecase/reference.py` (`ReferenceQueries`,
`SeedReference`), `usecase/forecast.py` (`TrainForecast`, `ForecastQueries`) and
`usecase/briefing.py` (`RouteBriefing` sends a digest of a stored report to the `LanguageModel`
and stores the validated answer; without a model it raises `LanguageModelUnavailable`). Pure
calculations live in `domain/` (`recognition.py`, `extras.py`, `needs.py`, `route.py`,
`machining.py`, `forecast.py`).
Domain errors live in `domain/errors.py`. Modules outside `adapter/log/`, `main.py` included, do
not import `logging`.

Settings are parsed in `settings.py`; the user-facing list with defaults is in `RUNNING.md`.
Entry points besides the API: `python -m app.seed` and `python -m app.cli run`.

## Composition

`main.py` exposes `create_app()` (run as `uvicorn app.main:create_app --factory`). It reads
`Settings`, builds a `StdlibLogger` for `ErrorHandlers` and, in the lifespan, `Services` through
`build_services`, which opens the PostgreSQL pool and closes it at shutdown. Each use case is
stored on `app.state` (`pipeline`, `runs`, `reference`, `forecast`, `briefing` and others); its router reads
it through a `Depends` function in `controller/state.py`. The seed and the CLI call the same
`build_services`.

`controller/errors.py` owns the error envelope and `STATUS_BY_ERROR`. `controller/router.py` holds
`api_router_v1` with the `/api/v1` prefix; feature routers carry no prefix and are included there,
and `main.py` mounts only `api_router_v1`. `controller/health/` is the Compose healthcheck.

`docker-bake.hcl` builds `backend/Dockerfile`; the `backend` Compose service only runs the built
image. `claude-agent-sdk` and `openai-codex` form the `llm` dependency group: installed by default
locally, in the image only with `LLM=true` (`LLM=true docker buildx bake`). Add new dependencies
with `uv add`; the Dockerfile installs strictly from `uv.lock`. When bootstrapping a project, add
migrations, the storage service and the real first scenario together.
