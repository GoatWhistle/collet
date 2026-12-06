# Running and checking the project

The stand is a Next.js frontend, a FastAPI backend and PostgreSQL 16. Compose applies the dbmate
migrations, seeds the reference tables and machine history from `data/reference/`, trains the
failure model and then starts the backend. The seed and every new part call the language model
(`LANGUAGE_MODEL=claude` through the token proxy); without it the seed and planning stop with
503 `language_model_unavailable`.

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
| `PUT /reference/norms`, `PUT /reference/rules` | Multipart `file`: a new norms document (A04 DOCX or text) or feature rules (CSV or text); the model reads it into norms, rules, operation roles, precision limits and ordering rules, stores them and returns the catalog; 422 for an empty file |
| `POST /reference/machines`, `PATCH /reference/machines/{id}`, `DELETE /reference/machines/{id}` | Add a machine (JSON `MachineInput`; `like_machine_id` copies the tooling and cutting modes of that machine; the new id is listed on its `operation_ids`), update `{available, load_pct}` (load 0–100 %), delete a machine and its id from operations, resources and modes (readings and events stay) |
| `POST /reference/resources`, `DELETE /reference/resources/{id}` | Add a tool or other A06_01 resource; delete one |
| `GET /parts`, `GET /parts/{id}`, `GET /parts/{id}/geometry` | Stored parts (case parts by id, then uploads newest first) with designation, name, material, size, A02 element and run counts; STEP geometry of a part |
| `GET /parts/{id}/task` | Stored A03 task of a part parsed like a run reads it (material, blank and part size, batch, elements, forecast moment and horizon); 404 `task_not_found` when the part has none |
| `POST /parts`, `DELETE /parts/{id}` | Store a part (multipart: `step`, `requirements`, optional `task`, `designation`); files are read before storing. Delete a part; its runs keep their own inputs |
| `POST /parts/{id}/runs` | Run a stored part (multipart: optional `task`, else the stored one; repeated `machine_ids`: listed machines available, all others not; `load` as a JSON object machine id → 0–100 %; `mode`) |
| `GET /forecast/model`, `POST /forecast/train` | Stored failure model with metrics; retrain on the real bearing failures in `data/open/ims_bearing_levels.csv` (open NASA IMS data) and score on A08 and A09, which are never used for training. `metrics.day_ahead` holds the week-by-week check of a second model trained on A08 for failures 24–48 h ahead, with the permutation and failure-schedule baselines, and its alarms at a threshold chosen on the training windows of each week (`precision`, `recall`, `false_alarm_rate`, `failures_warned` of `failures_total`, `median_lead_h`) |
| `GET /vibration/recordings`, `GET /vibration/recordings/{name}`, `POST /vibration/analyze` | Oscilloscope `.dat` telemetry from `data/vibration/telemetry` or a multipart `file` (up to 80 MB): acceleration (3.9 mV per m/s²) is integrated to velocity in 10–1000 Hz. Per channel: `kind` (`vibration`, or `rev_mark` for a two-level pulse channel, which carries only `rpm`), overall RMS, peak, crest factor and GOST R 72040.1 zone (`null` with `fault` `implausible_level` above 71 mm/s), `zone_shares` of windows per zone, RMS, peak and crest per window (0.1 s, at most 600 windows), `spectrum` (Welch velocity amplitude, mm/s RMS, 10–1000 Hz, at most 400 peak-kept bins) and `envelope` (envelope spectrum of 500–5000 Hz acceleration, m/s², 1–500 Hz, with the median `floor`); 404 `recording_not_found`, 422 `invalid_vibration_file` |
| `GET /forecast/readings?machine=M01` | Machine readings and events for the charts |
| `GET /runs/demo`, `POST /runs/demo/{part}` | Case parts in `data/parts/`; run one with an availability override, `load` (machine id → 0–100 %) and `mode` (`auto` or `interactive`) |
| `POST /runs` | Run on uploaded files (multipart: `step`, `requirements`, `task`, optional `readings`, `availability`, `mode`) |
| `POST /runs/availability` | Parse an A10_03 file into machine availability |
| `GET /runs`, `GET /runs/{id}`, `GET /runs/{id}/geometry` | Run list, full report, STEP geometry for the part view; `links` in the report lists the operation precedences (`requires` or `order`, `datum`, reason) with the rule each follows from (feature rule, A04 norm, A05_02 operation note, part order or engineer directive); runs stored before this field have none |
| `POST /runs/{id}/rerun`, `GET /runs/{id}/compare/{other}` | Rerun with changed `availability` and `load` (merged over the parent run's), keeping the engineer directives and mode; the first agent step `machines` recomputes risk and load, the report lists `load` rows `[machine, percent, overridden]` and each candidate's `load_pct`; machine cost is risk + 0.5 × load, a machine at 100 % is rejected with `machine_fully_loaded`; diff of two runs |
| `GET /runs/{id}/messages`, `POST /runs/{id}/messages` | Chat thread of the run lineage; a message `{text}` becomes directives, a replan and, when the directives change, a child run (`run_id` in the answer) |
| `POST /runs/{id}/decisions` | Answer a pending decision `{decision_id, option_id}`; the same run is replanned and, when nothing blocking is left, gets its documents |
| `GET /runs/{id}/briefing`, `POST /runs/{id}/briefing` | Stored plain-language briefing of the route (`briefing: null` until generated); generate it with the configured language model |
| `GET /runs/{id}/documents`, `GET /runs/{id}/documents/{kind}` | Stored documents: `route_card`, `operation_cards`, `summary`, `workbook`, `sketch`, `package` |

Errors use the envelope `{code, message}`; the frontend renders `errors:api.<code>`. An unknown
decision answers 404 `decision_not_found`, an unknown option 422 `option_not_found`. Parts: 404
`part_not_found`; an unreadable STEP, CSV or DOCX 422 `invalid_case_file` (nothing is stored); a
run of a part without a stored or uploaded task 422 `task_required`. Machines and resources: 404
`machine_not_found` or `resource_not_found` for the id in the path; 409 `machine_exists` or
`resource_exists`; 422 `operation_not_found`, 422 `machine_not_found` for an unknown machine in
`machine_ids` or `like_machine_id`, 422 `invalid_equipment_id`. Deleting a resource that
transitions use is allowed: the planner then blocks the operations that need it
(`tool_not_in_catalog`) or asks about the affected element. `GET /runs` gives each run `part_id`
(the stored part it came from, `null` for runs from uploaded files) and `designation` (the part
designation from the task). A machine without readings gets no forecast risk and a question in
the report.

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

In `frontend/`: `npm ci` and `npm run dev` (port 5173). The Next.js route handler
`src/app/api/[...path]/route.ts` forwards `/api` to `API_UPSTREAM` (default
`http://localhost:8000`). After a backend schema change run `npm run api:types` with the backend
running. The 3D scenes need a browser with WebGL2. The header button switches the whole app to a
flat view (`localStorage` key `scene`): the part becomes a dimensioned top-view drawing, machines
and tools become images from `public/flat/`, and no WebGL context is created. Without WebGL2, or
with at most two CPU cores or 2 GB of memory, the flat view is the default.

### Language model

The shop rule books are read by the model too. At seed time, and on `PUT /reference/norms` or
`PUT /reference/rules`, the text of A04 and of the feature rules goes to the model together with
A05_02 and A05_03; it returns the norms with their topics, the rules, the transport, deburring
and control operations, the precision limits and every ordering the documents state, each with
its norm or rule id. The result is stored in `shop_policy` with the source texts, so planning
does not call the model for it again. For each part the model adds the part's own orderings
(the operation producing a datum before the operations measured from it, mentions of elements
in transitions); the code drops ids absent from the reference and resolves cycles.

Planning needs a provider. The geometry agent sends the A02 elements and the STEP faces (type,
size, axis, neighbours) to the model with a JSON schema; the model picks a strategy (`base`,
`envelope`, `hole`, `pocket`, `step`, `absent`) and the faces of each element. The faces are then
measured and checked against the A02 limits in code, so a wrong pick shows up as `mismatch` or
`missing`, never as a silent match. The answer is cached per STEP and A02 in the backend process.
The A03 task is read by the model as well (part, material, blank and part sizes, batch, forecast
moment). Chat messages are parsed only by the model; its directives are checked against the case
ids and the verifier like any other, and a model failure answers 503 instead of a guess. The shop
policy also classifies every A06_01 resource (drill, reamer, mill, holder, fixture and so on),
marks rough and finishing transitions, re-setups and drilling before reaming, names the machines
that cut metal, gives the operation numbering order and the finishing allowance; the transition
plans, cutting depths and the access check use these instead of words in the texts.

Case files are recognised by the model too. A case or reference folder is listed with each file's
name and the start of its content, and the model says which file is the STEP model, A02, A03,
A05_01 and so on; file names do not have to follow the case pattern. Every CSV goes through the
model's column mapping unless its header already names every required column: the model maps the
user's headers to the expected ones and the yes/no words of the availability column, the code
rewrites the table and parses it. Machines and resources are classified by the model at seed time
and whenever one is added (machine kind, tool family and 3D shape); the catalog returns them as
`kind`, `family` and `shape`.

A few numbers stay fixed in code because no case document sets them and A07_02 asks the team to
state its own risk bounds: risk levels medium from 0.3 and high from 0.6 (`domain/forecast.py`),
the 0.05 mm tolerance for comparing model faces with A02 coordinates and sizes
(`domain/element_match.py`), the machine change penalties 0.1, 0.01 and 1.0 per objective
(`domain/assignment.py`) and a 24 h forecast horizon when A03 gives none.

With `LANGUAGE_MODEL=claude` the Claude Agent SDK starts its bundled Claude CLI. Behind an HTTPS
proxy with its own CA and an OAuth token in a file, set `CLAUDE_PROXY`, `CLAUDE_CA_FILE` and
`CLAUDE_TOKEN_FILE`; in Compose the backend reaches a proxy on the host as
`host.docker.internal` and gets both files through `CLAUDE_CA_HOST_FILE` and
`CLAUDE_TOKEN_HOST_FILE`.

### Route briefing with Codex

To generate briefings locally, sign in once with the Codex CLI (`codex login`) and start the
backend from `backend/` with the provider set:

```sh
LANGUAGE_MODEL=codex uv run uvicorn app.main:create_app --factory --port 8001
```

The `openai-codex` SDK from the `codex` dependency group (`uv sync --group codex`) starts its bundled Codex binary, which
reads the login stored in `~/.codex`; no key goes into `.env` or the repository. Point the
frontend at that backend with `API_UPSTREAM=http://localhost:8001 npm run dev`. Each briefing is one
request on the signed-in Codex account and is stored in `run_briefing`, so reopening a run does
not call the model again. The Compose backend image has no Codex SDK and no Codex login.

The Compose backend can use the OpenAI-compatible API of MAI (`api-ai.mai.ru`, model
`DeepSeek-V4-Flash`) without the SDK. Put the key into `.env` next to the provider:

```sh
LANGUAGE_MODEL=deepseek
DEEPSEEK_API_KEY=<key>
DEEPSEEK_CA_FILE=certs/russian_trusted_root_ca.pem
```

The server presents a certificate of the Russian Trusted Root CA (Минцифры). The image ships it
in `backend/certs/` and adds it to the default trust list for the model client only; TLS checks
stay on. One chat message or briefing takes about 10–20 s on this model.

## Verify the frontend

From `frontend/`:

```sh
npm ci
npm run verify
npm run shots -- --routes "/,/runs/new,/machines,/parts,/tools" --out ../.local/shots
```

`npm run verify` checks the project rules (file length, no comments, Cyrillic only in RU
dictionaries, requests only through `src/lib/api`, folder size, RU and EN key parity), types,
Biome and the production build. `npm run shots` renders 375px and 1440px PNGs of the given routes
from the running dev server (`--base`, default `http://localhost:5173`; `--locales ru,en`,
`--themes light,dark` (default light), `--scene 3d` or `flat` (default the device choice),
`--wait` for 3D scenes, `--full` for whole pages). Files are
named `<width>-<locale>-<theme>.png`. Run pages need a run id, for example
`--routes "/runs/<id>,/runs/<id>?step=2"`; `?step=` opens that operation's card, `?op=OP30` the
card of an operation by number or id, `?machine=M02` a machine forecast, `?agents=1` the agents
sheet, `?graph=1` the operation graph (`?graph=OP30` with that operation, `?graph=FR01` with the
links of that rule selected) and `?doc=route`, `operations`, `control` or `sketch` the documents sheet on the route card,
operation cards, inspection card or sketch card (with `?op=`, the card of that operation).

| Command or setting | When to use it |
| --- | --- |
| `API_UPSTREAM` | Point the local Next.js proxy at an existing backend |
| `npx playwright install chromium` | Browser binary for `npm run shots` and the phone audit |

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
upload, invalid STEP (422), unknown run (404), machine load (`test_machine_load.py`: machines step first, 100 % load rejects a machine, 99 % load moves work, out-of-range load 422, stored load used by a new run, load sent with a part run and rejected when out of range or unknown), documents, reference, forecast and the briefing
without a language model (empty, then 503 `language_model_unavailable`). `test_dialog.py` sends
chat messages (pin, rejected skip of a prerequisite, rejected order, unsuitable machine, unclear
message with suggestions, a question about the route answered with its overview, an unclear message answered with examples), answers the high-risk decision of the NP-K condition change and checks
that a rerun keeps the directives.
`test_parts.py` lists the four case parts, stores NP-02 files under a new name, reads its
geometry, runs it with a machine subset and deletes it (its run stays readable); it also checks a
part without a task (422 `task_required`), unreadable files (422) and unknown ids.
`test_equipment.py` adds M09 like M01 and runs NP-01 with only M09, Q01 and LOG01 (all machining
on M09, a forecast question for M09), switches it off, deletes it and reruns; it checks duplicate
and unknown ids, adds and deletes a tool, and deletes T02 to see OP20 blocked before reseeding.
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
| `LANGUAGE_MODEL` | `none` | Provider that matches A02 elements to STEP faces, writes the route briefing and parses chat: `none`, `codex`, `claude` or `deepseek`; with `none` planning and the briefing answer 503 `language_model_unavailable` |
| `CLAUDE_PROXY`, `CLAUDE_CA_FILE`, `CLAUDE_TOKEN_FILE` | empty | HTTPS proxy, extra root certificate and file with the OAuth token for the Claude CLI of `LANGUAGE_MODEL=claude`; the token is read on every request |
| `CLAUDE_CA_HOST_FILE`, `CLAUDE_TOKEN_HOST_FILE` | `.local/claude/ca.crt`, `.local/claude/token` | Host files Compose mounts read-only as the certificate and the token |
| `LANGUAGE_MODEL_NAME` | empty | Model for the briefing; default `gpt-6.2-sol` with `codex`, `sonnet` with `claude`, `DEEPSEEK_MODEL` with `deepseek` |
| `DEEPSEEK_API_KEY` | empty | Key of the OpenAI-compatible API; required with `LANGUAGE_MODEL=deepseek` |
| `DEEPSEEK_URL`, `DEEPSEEK_MODEL` | `https://api-ai.mai.ru/v1`, `DeepSeek-V4-Flash` | Endpoint and model of that API |
| `DEEPSEEK_CA_FILE` | empty | Extra root certificate for the model client, relative to `backend/` |
| `BACKEND_PORT`, `FRONTEND_PORT`, `POSTGRES_PORT` | `8000`, `8080`, `5432` | Compose host ports |
| `LLM`, `TAG` | `true`, `latest` | Claude Agent SDK in the image and image tag at build time |
| `COMPOSE_PROJECT_NAME` | `app` | Compose project and image name prefix |
| `SITE_URL` | empty | Public URL baked into the frontend image for social cards |
| `API_UPSTREAM` | `http://backend:8000` | Backend address the Next.js server forwards `/api` to inside Compose |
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
