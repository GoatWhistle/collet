---
name: frontend-e2e
description: "Use when writing, running or repairing Playwright coverage for a frontend journey on desktop, Android and iOS, including real API recovery and mobile evidence."
---

# Verify the product journey

Use `frontend/` as the working directory. Read the screen spec and identify a failure that
a screenshot or a component test could miss. Add the case to `e2e/<journey>.spec.ts` with a name
that explains the observable outcome. The template's health/retry and 404/preferences journeys
are working examples. At kickoff, add the real domain journey as soon as its first slice exists.

- **Arrange.** Use a known seeded entity, or create it through the normal API with a run-specific
  ID. Isolate state between workers. Use the dictionary for accessible names and deterministic
  user settings where relevant. Reserve stubs for the failure being exercised inside the test.
- **Act.** Enter through a real URL. Tap on phones and exercise keyboard activation on desktop.
  Open the overlay or detail, complete the primary action and follow the return path. If
  relevant, check orientation changes with an active selection, dismissal and focus return,
  retained draft input and reduced motion. Assert the hit target actually receives the action.
- **Assert.** Match the response and visible result for the same entity. For writes, reload
  and confirm the saved change. Interrupt one request, confirm the recovery affordance, then
  let retry reach the real backend. A success fixture cannot establish stand verification.
- **Motion.** For accepted [interaction timelines](../motion-spec/SKILL.md), inspect the live
  animation's timing and keyframes, commit point and final state. Exercise Back/Forward, two
  quick activations, keyboard and reduced motion with input retained. Test immediate fallback
  for an unavailable animation API when the product relies on it.
- **Run.** On first setup run `npm ci` and `npx playwright install chromium webkit`. Use
  `npm run e2e -- --project=android` for a focused iteration and `npm run verify:full` for the
  complete gate. Local runs start Vite and the real offline FastAPI backend using `uv`.
  Set `E2E_BASE_URL` to exercise an existing test stand. Use isolated test records there.
- **Inspect.** Open `npx playwright show-report` and inspect phone screenshots, failures and
  traces. Use [mobile-adapt](../mobile-adapt/SKILL.md) for overflow, target geometry and input
  zoom, and the [frontend audit format](../frontend-audit/FORMAT.md) to write the observed
  outcome, device/engine, locale, theme, capture path and remaining gap in English.
  Record emulation and physical-device runs separately. If the scenario depends on the OS
  keyboard, camera, microphone or system gestures, identify the exact physical check still due.

For a conversation journey, select the applicable cases from [chat-review](../chat-review/SKILL.md).

Keep the desktop and phone journey in one spec when the outcome is shared. Use separate cases
for different interaction paths. Expand the axe route set when adding a screen and cover its
opened or failed states where the accessibility tree changes. Replay the specific regression,
then rerun the full gate; label setup failures separately from product findings.
