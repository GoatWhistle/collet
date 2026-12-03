---
name: frontend-delivery
description: "Use when building or revising a product journey from screen specification and API wiring through phone interaction checks and verified jury materials."
---

# Deliver a working frontend journey

The one process for a screen or a journey. Start from the requested behavior, the jury route and
`frontend/AGENTS.md`. For a narrow change, resume at the affected step. Finish the P0 route end to
end before polishing any screen.

1. **Specify before code.** Answer, in a few lines of the reply or the PR description:
   - route, entry point and the user who opens it;
   - the decision they make and the visible outcome they can check;
   - endpoints the screen reads and writes, and who already owns that data or component;
   - states: loading, empty, failure with recovery, ready;
   - the phone layout: [mobile-first](../mobile-first/SKILL.md) for a new screen,
     [mobile-adapt](../mobile-adapt/SKILL.md) for an existing desktop one;
   - devices, themes and locales in scope.

   Ask the user only for a decision the brief does not settle. For parallel workers, the same
   answers are the contract in their issue.
2. **Build the whole slice.** Use the approved tokens in `frontend/DESIGN.md` and components
   from `shared/ui`; add a missing primitive there, not in the screen. Use `impeccable` for new
   UI. Wire the real API through the existing query and error layers and render every state from
   step 1. For a mutation, define double-tap, cancellation and retry with the backend owner. Run
   worst-case data through the screen: long and non-Latin names, empty
   and missing fields, huge counts, extreme numbers.
3. **Motion where state changes.** Use `animate` for each transition that tells the user
   something, then run `review-animations`.
4. **Verify on the running stand.** `npm run verify` passes. On seeded data, `npm run shots`
   captures 375 and 1440 in both themes and locales; add `-- --states live,loading,error` for the
   simulated states. From `frontend/`,
   `node ../skills/mobile-adapt/phone-audit.mjs --routes root,<route> --ready "main h1"` prints
   `no blocking findings`. Look at every PNG and check it against "A screen is not done if" in
   `frontend/AGENTS.md`. Do not drive the browser with scripts and do not write or run tests.
5. **Report and update consumers.** Name the captured route, the checks that ran and the gaps: a
   missing endpoint, an untested device. Give the person a hand-check list: the actions to
   perform, the failure and retry to trigger and what each should show. When accepted design decisions changed, propagate
   tokens, mark and fonts. When the jury scenario changed, update the README screenshot, demo
   instructions, deck or handout through that material's skill.

After the P0 route works end to end, and when the user asks or time allows, polish with
`impeccable critique` and `polish` or run [frontend-audit](../frontend-audit/SKILL.md).
