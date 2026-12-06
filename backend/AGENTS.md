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
| `StepModelReader` | `adapter/step/occt_reader.py` (OpenCascade through `cadquery-ocp-novtk`) | Planes, cylinders, cones, tori, spheres and freeform faces with parameters, neighbours, outlines and box; face ids `F<n>` follow OCCT face order |
| `CaseFileReader` | `adapter/casefiles/reader.py` (`CaseFiles`) | A02 to A10 CSV, A03 DOCX, plain text of A04 and of the feature rules for the model |
| `CaseLibrary` | `adapter/casefiles/library.py` (`FolderCaseLibrary`) | Lists the files of demo parts in `DATA_DIR/parts` and of `reference/` and `knowledge/`; `usecase/case_folders.py` lets the model assign file roles (`case_roles.py`) and CSV columns (`table_headers.py`) |
| `ForecastTrainer` | `adapter/ml/sklearn_forecast.py` | Logistic regression and the vibration baseline |
| `FailureExamples` | `adapter/opendata/bearing_examples.py` | Real bearing failure windows from the open NASA IMS data in `DATA_DIR/open/ims_bearing_levels.csv`; the forecast model trains on them and never on A08 |
| `DocumentRenderer` | `adapter/office/renderer.py` | DOCX, XLSX, PDF and ZIP of a run |
| `UnitOfWork` with `ReferenceRepository`, `MachineDataRepository`, `ForecastModelRepository`, `RunRepository`, `BriefingRepository`, `MessageRepository`, `PartRepository`, `EquipmentRepository` | `repository/postgres/` | psycopg 3 with SQL constants |
| `LanguageModel` | `adapter/llm/claude_agent.py` (`llm` group), `adapter/llm/codex_agent.py` (`codex` group), `adapter/llm/deepseek.py` | Reading A04 and the feature rules into the shop policy at seed and upload (`usecase/shop_policy.py`), matching A02 elements to STEP faces (`usecase/matching.py`), operation chains, setups and part orderings (`usecase/process_plan.py`), decisions on chamfers and fillets (`usecase/blend_plan.py`), route briefing and chat parsing; the route search and the verifier never call it |
| `Logger` | `adapter/log/stdlib.py` | Structured events over `logging` |

Planning is a deterministic plan, verify and repair loop:

- `usecase/pipeline.py` (`RunPipeline`): `plan` computes a run without saving it, `save` stores
  it (`replace_existing` continues an awaiting run in place), `execute` does both. The machines step
  (forecast risk and machine load) runs first, then requirements and geometry, then `usecase/planner.py` (`RoutePlanner`) repeats
  route (`agents/route.py`), transitions (`agents/transitions.py`) and verifier
  (`agents/verifier.py`) until no check yields a new repair. Documents render only when no
  blocking decision is pending (`status` `completed`, otherwise `awaiting_decision`).
- Domain: `directive.py` (engineer directives and their merge), `needs.py` (element chains with
  alternative rules), `precedence.py` (operation order from rules, notes, bases and element
  mentions), `route_graph.py` (the final precedences with the rule each cites, stored as
  `links` in the report), `assignment.py` and `routing.py` (candidates and the cost search), `cards.py`
  (transition cards), `verification.py` and `finding.py` (ten checks with a repair kind),
  `repair.py` (nogoods, restores, chain switches, dropped orders), `doubts.py` and `decision.py`
  (forks the engineer decides), `outcome.py` (applied or rejected directives), `feedback_schema.py` and `vocabulary.py` (the
  model's chat answer and the ids it may use), `policy.py` (the shop policy read by the model).
- `usecase/dialog.py` (`PlanDialog`): `send` parses a message with the `LanguageModel` (validated
  against the case ids; no rule fallback), merges directives, replans and stores a child run
  when the directives change; rejected directives are not kept. `answer` applies a decision option
  and replans the same run. Messages are stored per lineage root in `run_message`.
- Other use cases: `usecase/runs.py` (`RunQueries`, `RerunPipeline` keeps directives and mode,
  `StartDemoRun` links a demo run to its case part, `PartGeometry`), `usecase/parts.py`
  (`PartLibrary` validates a STEP, A02 and optional A03 with the readers before storing a part,
  lists, deletes and seeds case parts; `StartPartRun` runs a stored part with an uploaded or
  stored task and a machine set, recording `stored_part_id` in `RunInputs`), `usecase/equipment.py`
  (`EquipmentEditor` adds, toggles and deletes machines and adds and deletes resources; a machine
  added `like` another inherits its tooling), `usecase/reference.py`, `usecase/forecast.py` and
  `usecase/briefing.py` (`RouteBriefing`; without a model it raises `LanguageModelUnavailable`).
  The forecast agent asks about every catalog machine with tool slots that has no readings and
  gives it no risk; the planner shows `n/a` for it and adds no risk cost.
  Other pure calculations live in `domain/` (`recognition.py`, `extras.py`, `machining.py`,
  `forecast.py`).
Domain errors live in `domain/errors.py`. Modules outside `adapter/log/`, `main.py` included, do
not import `logging`.

Settings are parsed in `settings.py`; the user-facing list with defaults is in `RUNNING.md`.
Entry points besides the API: `python -m app.seed` and `python -m app.cli run` (`--interactive`
asks pending decisions in the terminal through `PlanDialog.answer`).

## Composition

`main.py` exposes `create_app()` (run as `uvicorn app.main:create_app --factory`). It reads
`Settings`, builds a `StdlibLogger` for `ErrorHandlers` and, in the lifespan, `Services` through
`build_services`, which opens the PostgreSQL pool and closes it at shutdown. Each use case is
stored on `app.state` (`pipeline`, `runs`, `reference`, `forecast`, `briefing`, `dialog` and others); its router reads
it through a `Depends` function in `controller/state.py`. The seed and the CLI call the same
`build_services`.

`controller/errors.py` owns the error envelope and `STATUS_BY_ERROR`. `controller/router.py` holds
`api_router_v1` with the `/api/v1` prefix; feature routers carry no prefix and are included there,
and `main.py` mounts only `api_router_v1`. `controller/health/` is the Compose healthcheck.

`docker-bake.hcl` builds `backend/Dockerfile`; the `backend` Compose service only runs the built
image. `claude-agent-sdk` forms the `llm` dependency group, installed by default locally and in the image
(`LLM=false docker buildx bake` drops it); `openai-codex` forms the `codex` group, installed only
on request (`uv sync --group codex`). Add new dependencies
with `uv add`; the Dockerfile installs strictly from `uv.lock`. When bootstrapping a project, add
migrations, the storage service and the real first scenario together.
