# Badges

Three rows under the promise, each centred in its own `<p align="center">`. Every badge is an
`<img>` with an `alt` that repeats its text in plain words; clickable ones are wrapped in `<a>`.

## Rows

| Row | Style | What goes in | Order |
|---|---|---|---|
| Calls to action | `style=for-the-badge&labelColor=<ink>` | Открыть вживую, Запустить, Документация, Для жюри | Live stand first when it exists; drop the live badge when it does not |
| Anchors | `style=flat-square`, single segment | One badge per `##` section, same words as the heading | Section order; Ограничения last, in the warning colour |
| Stack | `style=flat-square&labelColor=<ink>` | `роль-Технология_версия`: интерфейс, API, хранилище, модель, запуск | Product-specific first; only what is in the code; 4–7 badges |

## URL encoding

Path form: `https://img.shields.io/badge/<label>-<message>-<color>`; a single segment
`badge/<message>-<color>` gives a one-part badge.

| Want | Write | Example |
|---|---|---|
| Space | `_` (or `%20`) | `Для_жюри` |
| Literal underscore | `__` | `snake__case` |
| Literal dash | `--` | `bpmn--js`, `my--app.example.com` |
| Separator between label, message, colour | `-` | `API-FastAPI-0969da` |
| `/`, `#`, `?`, `%` | `%2F`, `%23`, `%3F`, `%25` | `CI%2FCD` |
| Cyrillic, `·` | raw UTF-8 works on GitHub; `%D0%…` also works | `хранилище-PostgreSQL_16` |
| Colour | hex without `#`, 3 or 6 digits | `9a6700` |

Query parameters: `style`, `labelColor`, `color`, `logo` (a simple-icons slug), `logoColor`. In HTML
attributes inside Markdown a raw `&` between parameters renders fine on GitHub.

A domain in the message doubles its dashes: `my-app.ru` becomes `my--app.ru`. A broken encoding shows
up as a wrong split of label and message, so open every URL once before committing.

## Colours

The template ships neutral defaults that render on both GitHub themes: ink `24292f`, accent `0969da`,
neutral `57606a`, warning `9a6700`. Replace the accent with the product accent from
`frontend/src/shared/styles/tokens/` once the brand is set; keep the warning colour distinct from the
accent. One accent per README.

## Anchors

An anchor badge links to the GitHub slug of its heading: lower case, punctuation dropped except `-`
and `_`, each space becomes `-`, Cyrillic kept, a repeated heading gets `-1`. "Посмотреть за две
минуты" → `#посмотреть-за-две-минуты`; "Пункт ТЗ о документации → где ответ" →
`#пункт-тз-о-документации--где-ответ`. Rename a heading and its badge in the same edit.

## Snippets

```html
<a href="https://my-app.example"><img src="https://img.shields.io/badge/Открыть_вживую-my--app.example-0969da?style=for-the-badge&labelColor=24292f" alt="Открыть вживую: my-app.example"/></a>
<a href="#ограничения"><img src="https://img.shields.io/badge/Ограничения-9a6700?style=flat-square" alt="Ограничения"/></a>
<img src="https://img.shields.io/badge/модель-Qwen3_8B_·_локально-0969da?style=flat-square&labelColor=24292f" alt="Модель: Qwen3 8B, локально"/>
```
