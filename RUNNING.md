# Running and checking the project

The stand is a React frontend, a FastAPI backend and PostgreSQL 16. Compose applies the dbmate
migrations, seeds the reference tables and machine history from `data/reference/`, trains the
failure model and then starts the backend. The main scenario runs without network access to
providers and without paid keys.

## Start the stand

From the root, with Docker and Compose v2:

```sh
cp .env.example .env
docker buildx bake
docker compose up
```

Open the [frontend](http://localhost:8080) or the [API documentation](http://localhost:8000/docs).
Compose starts `postgres`, then `migrate` (`dbmate up`), then `seed`
(`python -m app.seed --source /data`), then `backend` and `frontend`. Bake builds the images;
Compose uses local images named `<COMPOSE_PROJECT_NAME>-{backend,frontend}:<TAG>`. Building
images needs network access once.

## One command without the UI

The CLI runs the same pipeline on a folder that holds the case files under their original
names (STEP model, `A02` requirements CSV, `A03` task DOCX; optional `A10_01` readings and
`A10_03` availability):

```sh
cd backend
uv run python -m app.cli run --input ../data/parts/np-01 --out ../.local/out/np-01
uv run python -m app.cli run --input ../data/parts/np-01 --availability ../path/to/A10_03.csv --out ../.local/out/np-01-change
uv run python -m app.cli run --input ../data/defense/np-k/initial --availability "../data/defense/np-k/condition-change/!A10_03_Доступность_оборудования.csv" --out ../.local/out/np-k --interactive
```

Without `--interactive` a doubt takes the recommended option and lands in the questions. With it
the CLI prints each pending decision with numbered options, reads the choice from the terminal and
renders the documents once nothing is pending.

It needs the database from `docker compose up postgres migrate seed` or a local PostgreSQL with
`DATABASE_URL`. The output folder receives the route card and operation cards (DOCX), the
workbook (XLSX), the sketch card (PDF), the summary with forecast and questions (DOCX) and a ZIP
of all of them.

## API

All routes are under `/api/v1`; Swagger at `/docs` is generated from the code.

| Method and path | Purpose |
| --- | --- |
| `GET /health` | Process liveness |
| `GET /reference/catalog` | Machines, operations, transitions, resources, modes, norms, feature rules |
| `GET /reference/links` | Column links between the case tables |
| `GET /forecast/model`, `POST /forecast/train` | Stored failure model with metrics; retrain from A08 and A09 |
| `GET /forecast/readings?machine=M01` | Machine readings and events for the charts |
| `GET /runs/demo`, `POST /runs/demo/{part}` | Case parts in `data/parts/`; run one with an availability override and `mode` (`auto` or `interactive`) |
| `POST /runs` | Run on uploaded files (multipart: `step`, `requirements`, `task`, optional `readings`, `availability`, `mode`) |
| `POST /runs/availability` | Parse an A10_03 file into machine availability |
| `GET /runs`, `GET /runs/{id}`, `GET /runs/{id}/geometry` | Run list, full report, STEP geometry for the part view |
| `POST /runs/{id}/rerun`, `GET /runs/{id}/compare/{other}` | Rerun with changed availability, keeping the engineer directives and mode; diff of two runs |
| `GET /runs/{id}/messages`, `POST /runs/{id}/messages` | Chat thread of the run lineage; a message `{text}` becomes directives, a replan and, when the directives change, a child run (`run_id` in the answer) |
| `POST /runs/{id}/decisions` | Answer a pending decision `{decision_id, option_id}`; the same run is replanned and, when nothing blocking is left, gets its documents |
| `GET /runs/{id}/briefing`, `POST /runs/{id}/briefing` | Stored plain-language briefing of the route (`briefing: null` until generated); generate it with the configured language model |
| `GET /runs/{id}/documents`, `GET /runs/{id}/documents/{kind}` | Stored documents: `route_card`, `operation_cards`, `summary`, `workbook`, `sketch`, `package` |

Errors use the envelope `{code, message}`; the frontend renders `errors:api.<code>`. An unknown
decision answers 404 `decision_not_found`, an unknown option 422 `option_not_found`.

A run report carries `status` (`completed` or `awaiting_decision`), `mode`, `checks` (ten
verifier checks: passed, repaired, warning or failed), `repairs` (each error found in a draft and
the alternative taken), `directives` (engineer directives, applied or rejected with a reason) and
`decisions` (forks with options, the chosen one and who chose it). In `interactive` mode a
blocking fork (high failure risk without an alternative, a risk trade-off, an A02 element missing
in STEP, an operation found only by name) stops the run before the documents. Equal machines are a
non-blocking fork: the first one in A05_01 is taken and the engineer may change it.

## Develop locally

Use Node.js 22.18+ and npm, [uv](https://docs.astral.sh/uv/) and a PostgreSQL 16 on
`DATABASE_URL` (for example `docker compose up -d postgres migrate seed`). In `backend/`:

```sh
uv sync
uv run python -m app.seed --source ../data/reference
uv run uvicorn app.main:create_app --factory --reload
```

In `frontend/`: `npm ci` and `npm run dev`. Vite proxies `/api` to `API_URL`. After a backend
schema change run `npm run api:types` with the backend running. The route map needs a browser
with WebGL2; without it the run page shows the flat flow diagram.

### Route briefing with Codex

The briefing is optional: the route, the cards and the forecast never call a language model.
With a provider set, chat messages are parsed by the model too; its directives are checked
against the case ids and the verifier like any other, and the built-in rules take over when the
model fails.
To generate briefings locally, sign in once with the Codex CLI (`codex login`) and start the
backend from `backend/` with the provider set:

```sh
LANGUAGE_MODEL=codex uv run uvicorn app.main:create_app --factory --port 8001
```

The `openai-codex` SDK from the `llm` dependency group starts its bundled Codex binary, which
reads the login stored in `~/.codex`; no key goes into `.env` or the repository. Point the
frontend at that backend with `API_URL=http://localhost:8001 npm run dev`. Each briefing is one
request on the signed-in Codex account and is stored in `run_briefing`, so reopening a run does
not call the model again. The Compose backend image is built without the SDK unless
`LLM=true`, and it has no Codex login; keep `LANGUAGE_MODEL=none` there.

## Verify the frontend

From `frontend/`:

```sh
npm ci
npm run verify
npm run shots -- --routes "root,reference,model" --out ../.local/shots
```

`npm run verify` checks the 36 project rules, types, lint and the production build. `npm run
shots` renders 375px and 1440px PNGs of the given routes from the running stand; run pages need
a run id, for example `--routes "runs/<id>,runs/<id>?tab=part"`.

| Command or setting | When to use it |
| --- | --- |
| `API_URL` | Point the local Vite proxy at an existing backend |
| `npx playwright install chromium` | Browser binary for `npm run shots`, `npm run brand:assets` and the phone audit |

## Backend and presentation checks

In `backend/`, with the database seeded:

```sh
uv run ruff check .
uv run ruff format --check .
uv run mypy .
uv run pytest
```

The API tests in `backend/tests/api/` call `/api/v1` through the app against the database on
`DATABASE_URL`: demo runs of NP-01, rerun without M01, blocked milling with M01 and M02 off,
upload, invalid STEP (422), unknown run (404), documents, reference, forecast and the briefing
without a language model (empty, then 503 `language_model_unavailable`). `test_dialog.py` sends
chat messages (pin, rejected skip of a prerequisite, rejected order, unsuitable machine, unclear
message with suggestions), answers the high-risk decision of the NP-K condition change and checks
that a rerun keeps the directives.
`test_unfamiliar.py` runs parts the stand has not seen and changed machine parameters: the
defense part NP-K, a plate with chamfered holes (`tests/api/parts/fz-lplate`: the part
`Mechanical Parts/Mountings/Joining_plate/L_shaped_5_holes-Plate.step` of the
[FreeCAD library](https://github.com/FreeCAD/FreeCAD-library), CC BY 3.0, turned so that the
thickness is along Z and moved to the origin) and a block with a narrow pocket
(`tests/api/parts/mf-07`, model `4-8-11-12-14-23` of the
[MFCAD dataset](https://github.com/hducg/MFCAD), MIT). It reseeds A05_01 with slow spindles,
coarse positioning, an extra machine, untidy numbers and a three-slot tool magazine on M01 (the
verifier moves work to M02), and restores the reference afterwards.

In `presentation/` run `npm ci` and `npm run build`.

## Configuration and troubleshooting

| Variable | Default | Effect |
| --- | --- | --- |
| `DATABASE_URL` | `postgresql://app:app@localhost:5432/app` | PostgreSQL for reference data, runs and documents |
| `DATA_DIR` | `data/` of the repository | Case folder for demo parts and the seed |
| `DOCUMENT_FONT` | empty | TTF used in the PDF sketch card; Compose installs DejaVu Sans |
| `LANGUAGE_MODEL` | `none` | Provider of the route briefing and of chat parsing: `none`, `codex` or `claude`; with `none` the briefing answers 503 `language_model_unavailable` and chat messages are parsed by the built-in rules |
| `LANGUAGE_MODEL_NAME` | empty | Model for the briefing; default `gpt-6.2-sol` with `codex`, `sonnet` with `claude` |
| `BACKEND_PORT`, `FRONTEND_PORT`, `POSTGRES_PORT` | `8000`, `8080`, `5432` | Compose host ports |
| `LLM`, `TAG` | `false`, `latest` | Optional SDKs and image tag at build time |
| `COMPOSE_PROJECT_NAME` | `app` | Compose project and image name prefix |
| `SITE_URL` | empty | Public URL baked into the frontend image for social cards |
| `API_UPSTREAM` | `http://backend:8000` | Backend address nginx proxies `/api` to inside Compose |
| `API_SCHEMA_URL` | `http://localhost:8000/openapi.json` | OpenAPI source for `npm run api:types` |

A run answers 503 `reference_not_seeded` until the seed has loaded the reference tables, and the
forecast agent needs a trained model (`forecast_not_trained`; the seed trains one, `POST
/forecast/train` retrains). If a briefing answers 503 `model_failure`, the backend log names the
provider error: a model the signed-in account cannot use, or a missing `codex login`. If a Compose port is occupied, set its host port in `.env`. If the
API card on the home page reports an error, check `docker compose ps` and `docker compose logs
backend seed`. If `docker compose up` reports `No such image: app-backend:latest` after a
successful Bake, the active buildx builder uses the `docker-container` driver and did not load the
images: run `docker buildx bake --builder desktop-linux` (or `--builder default`).

[Project README](README.md)
