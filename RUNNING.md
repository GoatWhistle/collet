# Running and testing the project

The starter has a frontend, a FastAPI backend and a speech service. The backend implements
`GET /api/v1/health`, the streaming chat and speech recognition described in [Chat](#chat). Add
domain scenarios, seed data and migrations as the project grows.

## Start the stand

From the root, with Docker and Compose v2:

```sh
cp .env.example .env
docker buildx bake
docker compose up
```

Open the [frontend](http://localhost:8080) or the [API documentation](http://localhost:8000/docs).
Bake builds the images; Compose uses local images named
`<COMPOSE_PROJECT_NAME>-{backend,frontend,speech}:<TAG>`. Initial dependency installation and image
builds require network access. Services read runtime variables from `.env` when present.

The default backend runs with local deterministic decisions. To include the optional language
model SDKs, use `LLM=true docker buildx bake` in a POSIX shell before starting Compose.
Bake reads `LLM`, `TAG`, `SITE_URL` and `COMPOSE_PROJECT_NAME` from the shell environment.

## Speech service

`speech/` recognizes dictated Russian, Uzbek, Kazakh and Kyrgyz with GigaAM and reads answers
aloud with Piper voices. It is the service behind voice input and spoken replies in the chat.
It is built and started with the rest of the stand. Its image is large, and the first start
downloads the models into the `speech-models` volume, so allow time and network access for it.

It listens on `127.0.0.1:8003`. `GET /health` answers `ready` once both models are loaded.
`POST /v1/audio/transcriptions` takes a mono 16 kHz WAV with `model` and `language` fields,
`GET /v1/audio/voices` lists voices and `POST /v1/audio/speech` returns WAV for `{"input",
"language"}`.

| Setting | Default | Meaning |
| --- | --- | --- |
| `SPEECH_MODEL` | `multilingual_v2_rnnt` | GigaAM model; a request naming another model is rejected, so callers such as the chat preview need the same value in their environment |
| `SPEECH_VOICES` | `ru=ru_RU-denis-medium,kk=kk_KZ-issai-high,en=en_US-ljspeech-medium` | Piper voice per language |
| `SPEECH_PORT` | `8003` | Host port |

The chat preview proxies it as the product backend would:
`python3 work/design/chat/preview.py --speech-url http://127.0.0.1:8003/v1`.

## Chat

The [chat page](http://localhost:8080/chat) streams answers from `POST /api/v1/chat/stream`. The
client sends the whole thread as `{"messages": [{"role", "content"}], "language"}` and keeps it in
browser storage; the backend stores nothing. The response is `text/event-stream` with the events
`start`, `step` (tool progress), `delta`, then one terminal `done` with the full text or `error`
with a code. A request that breaks the conversation rules gets 422 before the stream starts.

Replies are Markdown with GitHub tables, LaTeX in `$…$`, `$$…$$`, `\(…\)` or `\[…\]`, and two
fenced blocks: `svg` holds one complete `<svg>` element, shown as an image, and `chart` holds JSON
`{"type": "line" | "bar", "title", "x", "y": [keys], "unit", "data": [rows]}`. The system prompt
in `backend/src/app/usecase/chat_prompt.py` tells the model this contract.

| Setting | Default | Meaning |
| --- | --- | --- |
| `CHAT_MODEL` | `demo` | `demo` answers offline from the question (formula, chart, SVG, code); `openai` uses any OpenAI-compatible Chat Completions API |
| `CHAT_MODEL_URL` | `https://api.openai.com/v1` | API base: OpenAI, vLLM, Ollama (`http://host:11434/v1`), OpenRouter |
| `CHAT_MODEL_API_KEY` | empty | Bearer key; empty sends no header |
| `CHAT_MODEL_NAME` | `gpt-4o-mini` | Model name sent upstream |
| `CHAT_MODEL_TIMEOUT_S` | `60` | Upstream timeout in seconds |

Dictation records 16 kHz mono WAV in the browser, stops after three seconds of silence, the finish
button or one minute, and posts it to `POST /api/v1/audio/transcriptions` (multipart `file` and
`language`, the OpenAI Whisper shape). After a pause the recognized question is sent; the finish
button puts it into the draft instead. The microphone appears only in a secure context when
`GET /api/v1/speech` reports `available`.

| Setting | Default | Meaning |
| --- | --- | --- |
| `SPEECH_URL` | empty; `http://speech:8003/v1` in Compose | OpenAI-compatible transcription base; empty hides the microphone |
| `SPEECH_HEALTH_URL` | `SPEECH_URL` without `/v1`, plus `/health` | Availability probe; for OpenAI set `https://api.openai.com/v1/models` |
| `SPEECH_API_KEY` | empty | Bearer key for the transcription API |
| `SPEECH_MODEL` | `multilingual_v2_rnnt` | Model sent upstream; `whisper-1` for OpenAI |
| `SPEECH_MAX_BYTES` | `10485760` | Larger clips get 413 |
| `SPEECH_LANGUAGES` | `ru,en` | Languages reported to the client |

To restyle the chat, override `--chat-*`, `--font-size-chat-*`, `--radius-chat-*` and
`--shadow-chat-*` in the product token files; the defaults live in
`frontend/src/shared/styles/tokens/chat.css`. `ChatPanel` takes `title`, `suggestions`,
`headerActions`, `storageKey` and `blocks`, a map from a fence language to a renderer that
replaces or adds a block type.

## Develop locally

Use Node.js 22.18+ and npm. In `frontend/` run `npm ci` and `npm run dev`. Vite prints the URL.
For the backend install [uv](https://docs.astral.sh/uv/). In `backend/` run:

```sh
uv sync
uv run uvicorn app.main:create_app --factory --reload
```

To omit the optional SDKs, pass `--no-group llm` to both uv commands.

## Verify the frontend

From `frontend/`:

```sh
npm ci
npx playwright install chromium webkit
npm run verify:full
```

The full run checks project rules, types, lint, unit tests and the production build, then runs
Playwright against Vite (port 15179) and the actual FastAPI service (port 8179). Playwright
starts and stops both. Local backend startup uses uv with the locked runtime dependencies in an
isolated environment, the lexical provider and no language model.

| Command or setting | When to use it |
| --- | --- |
| `npm run verify` | Rules, typecheck, lint, unit tests and build during development |
| `npm run e2e` | Browser journeys and axe checks on desktop Chromium, Android Chromium and iOS WebKit profiles |
| `npm run e2e -- --project=ios` | Iterate on one browser profile; the other projects are `android` and `chromium` |
| `E2E_BASE_URL` | Target an existing test stand, for example `http://localhost:8080`; the runner leaves its servers running |
| `API_URL` | Point the local Vite proxy at an existing backend, starting only the frontend |
| `npx playwright show-report` | Open the HTML report with phone captures, failure screenshots and traces |

The starter exercises 404 recovery, persisted language and theme, a failed request followed by
retry against the real API, reflow and touch activation. Add the project's seeded jury scenario
as soon as the domain endpoint exists. Record physical-device evidence separately for system
keyboards, cameras and gestures when the product uses them.

## Backend and presentation checks

In `backend/` run:

```sh
uv run ruff check .
uv run ruff format --check .
uv run mypy .
uv run pytest tests/unit
uv run pytest tests/integration
```

Unit tests work without storage or network calls. Integration tests use the local infrastructure
their scenarios require. `uv run pytest` runs both groups. Adapter unit tests substitute the SDK
call. A live provider check requires credentials, incurs provider cost and runs on explicit request.

In `presentation/` run `npm ci` and `npm run build`.

## Configuration and troubleshooting

| Variable | Default | Effect |
| --- | --- | --- |
| `DECISION_MODEL` | `lexical` | Local implementation or `system_one` for the HTTP decision model |
| `DECISION_MODEL_URL` | `https://api.typesafe.ai` | Base URL for the System One `/v1/systemone` contract |
| `DECISION_MODEL_API_KEY` | empty | Optional authorization for the decision model |
| `DECISION_MODEL_TIMEOUT_S` | `10` | Model request timeout in seconds |
| `LANGUAGE_MODEL` | `none` | Language provider identifier from [LanguageProvider](backend/src/app/settings.py) |
| `BACKEND_PORT`, `FRONTEND_PORT` | `8000`, `8080` | Compose host ports |
| `LLM`, `TAG` | `false`, `latest` | Optional SDKs and image tag at build time |

If a Compose port is occupied, set its host port in `.env`. If the API card reports an error,
check `docker compose ps backend`, `docker compose logs backend` and `API_UPSTREAM`. Invalid
provider settings name the variable and supported values at startup. For missing images, rerun
Bake with the same project name and tag. For missing browser binaries, repeat the Playwright
install command above. On a Linux runner use `npx playwright install --with-deps chromium webkit`
if system browser libraries are missing.

[Project README](README.md)
