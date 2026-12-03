# {{Screen name}}

{{Who opens this screen, which decision they make and what they can verify afterwards.}}

Route: `/{{path}}` · Role: {{role}} · Feature: `frontend/src/features/{{feature}}/`
Dictionary: `{{ns}}` · [Architecture](../../docs/architecture.md) · [API](../../docs/api.md) · [Glossary](../../docs/glossary.md)

## Task and evidence

| User and entry point | Primary action | Visible outcome and data change | Jury step |
| --- | --- | --- | --- |
| {{role, starting entity, previous screen}} | {{action}} | {{result the user can check}} | {{step in the [jury route](../../docs/for-jury.md)}} |

## Information and layout

Name what the user sees first, the evidence for the decision and the secondary metadata.
Describe the signature data component when the relationship between values matters.

| Viewport | Composition and interactions |
| --- | --- |
| Small phone, 360 × 640 | {{first viewport, primary touch target, treatment of long labels}} |
| Typical phone, portrait and landscape | {{navigation, panel order, overflow actions, state retained on rotation}} |
| Tablet, 768 and 1024 | {{which panels can coexist and where selection remains visible}} |
| Desktop, 1440 and 1920 | {{list, details, filters and how additional width serves the task}} |

| Desktop operation | Phone control and destination | Back, dismissal or retry outcome |
| --- | --- | --- |
| {{action or shortcut}} | {{reachable tap alternative}} | {{retained selection, scroll or draft}} |

Record device scope when a surface is commissioned for desktop only. For a form or overlay,
describe focus order, how the main action remains reachable with the keyboard open, and
which behavior requires a physical device.

## Data, actions and states

| Data or action | Source and refresh trigger | User feedback | Recovery and retained input |
| --- | --- | --- | --- |
| {{field or action}} | `{{METHOD /api/path}}`, {{trigger}} | {{visible result}} | {{error code, retry outcome}} |

| State | Trigger | What appears | Copy key |
| --- | --- | --- | --- |
| Loading | First request | Skeleton matching the layout after the loading delay | {{key if announced}} |
| Empty | {{condition}} | Empty state and available action | `{{ns}}:empty.title` |
| Failure | Request fails | Localized explanation and retry | `errors:api.<code>`, `common:action.retry` |
| Ready | {{condition}} | {{main content}} | {{key}} |
| Refreshing | Existing data is fetched again | Existing content stays visible | {{key if announced}} |
| {{Partial, read only or permission denied}} | {{condition}} | {{available action}} | `{{ns}}:{{key}}` |

## Text and motion

Source strings from `shared/i18n/locales/{ru,en}/{{ns}}.json`.

| Key | RU | EN |
| --- | --- | --- |
| `{{ns}}:title` | {{localized title}} | {{localized title}} |

| Trigger and commit | Surface and start → end | Timing and total | Interruption and accessibility | Evidence |
| --- | --- | --- | --- | --- |
| {{action, direction, instant of state change}} | {{property, origin, start and end}} | {{entry/exit tokens, resolved ms, delay, overlap, easing}} | {{repeat, focus, reduced motion, keyboard, fallback}} | {{catalog action and browser check}} |

## Verification

- Browser journey in `frontend/e2e/{{screen}}.spec.ts` with the seed, success assertion,
  failed transition and recovery. Record engine, device profile, theme and locale.
- Link screenshots of the same state before and after the fix and the accessibility findings.
- Record checks performed on hardware separately. Link the internal audit and list any gaps.
