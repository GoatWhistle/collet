# Frontend delivery and phone audit

26 November 2026. Starter home and missing-page routes on the working tree of
`docs/mobile-first-skills` at base `cd188d5`. The backend was the local FastAPI service with
offline providers. The starter's only live endpoint is `GET /api/v1/health`.

## What changed on the phone

| Finding | Change and verification |
| --- | --- |
| At 360 × 640 the locale samples occupied the first viewport. The API action required scrolling. | Put the API card first in DOM and reading order, shorten the introduction and show format labels beside values on narrow screens. Both phone engines assert that the action is in the initial viewport and can be tapped again after rotation. [Before](before/root-small.png) · [After](after/root-small.png) |
| The compact refresh button's visible box was 36 CSS px high. Hit padding extended beyond the box. | Touch pointers now get a 44 px control box through the shared sizing token. The browser journey measures the button and exercises it in portrait and landscape. [Baseline measurements](before/report.json) · [Final measurements](after/report.json) |
| At 430 px two columns of format rows squeezed individual digits onto another line. | Use one label/value pair per mobile row. The phone test checks the rendered numeric sample occupies one line through rotation. [Large phone](after/root-large.png) |
| The previous audit could report success for a misspelled device or compare overflow against a layout viewport already enlarged by content. | The CLI rejects unknown devices and measures against the requested CSS width. Regression fixtures cover a valid page, overflow, disabled zoom and a 404 HTTP response. |

## Verification

| Check | Observed result |
| --- | --- |
| `npm run verify:full` in `frontend/` | 36 source checks, typecheck, lint, 290 unit tests, production build and 20 browser tests passed |
| Browser journeys | Desktop Chromium, Android Chromium and iOS WebKit profiles. The failed health request exposes retry, then a real response restores the status. Language and theme persist through reload and navigation from a missing page. Desktop keyboard users can skip to main content. |
| Accessibility and layout | Axe checked both routes in light/dark and RU/EN on all three profiles. Both phone profiles exercised 360 × 640, 430 × 932 and 844 × 390 with touch and reduced motion. Captures are attached to the Playwright HTML report. |
| Phone layout audit | Ten captures across two routes on small, typical and large phones, landscape and tablet. No blocking findings. Capture waited for the live status or the missing-page heading. [Landscape](after/root-landscape.png) · [404](after/missing-page-small.png) · [JSON report](after/report.json) |
| Independent stand mode | Both Android journey cases passed with `E2E_BASE_URL` pointing at a separately started Vite/FastAPI stand. |
| Audit tooling | `node --test skills/mobile-adapt/phone-audit.test.mjs` passed both tests, including the failing fixtures. The catalog checker reported a touch context at 375 CSS px and a desktop context at 1440. |

Browser profiles emulate devices. On-screen keyboards, system gestures, notches,
camera and screen-reader behavior require hardware checks when they affect a future product
journey. Add the first domain scenario and its seed to the suite during hackathon kickoff.

[Run the checks](../../../docs/running.md) · [Frontend delivery](../../../skills/frontend-delivery/SKILL.md)
