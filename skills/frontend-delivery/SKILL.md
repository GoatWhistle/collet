---
name: frontend-delivery
description: "Use when building or revising a product journey from screen specification and API wiring through phone interaction tests and verified jury materials."
---

# Deliver a working frontend journey

Start from the requested behavior, the jury route and `frontend/AGENTS.md`. For a narrow change,
resume at the affected step. Carry the same object, action and expected result through the screen
specification, implementation, browser test and audit.

1. **Specify the slice.** Use [the screen specification](../../work/screens/_template.md)
   for `work/screens/<screen>.md`. Record entry route, persona, starting
   data, user decision, observable outcome and recovery from a realistic failure. Identify
   where the data comes from and which screens or shared components already own the behavior.
   List supported devices, themes and locales for this surface. Check explicit device scope
   before mapping it. The desktop jury brochure viewer has its own print workflow.
2. **Shape the interaction.** At kickoff, use [product-design-system](../product-design-system/SKILL.md)
   and its live catalog. For an approved system, reuse its tokens and components. Apply
   [mobile-first](../mobile-first/SKILL.md) for new phone screens or
   [mobile-adapt](../mobile-adapt/SKILL.md) for existing desktop layouts. Give each operation
   a reachable touch control. Decide what stays visible, what scrolls, and what survives back
   navigation, rotation or a retry. Use `frontend-design` and `impeccable` on the actual task.
3. **Implement the whole slice.** Wire the real API through the existing query and error
   layers. Render loading, success and the relevant empty, stale or failed state. For a
   mutation, define double-tap, cancellation and retry behavior with the backend owner. Start
   from shared components. Use `animate` for meaningful transitions and `break-ui` for
   long values, missing inputs and constrained viewports.
   For a chat journey, use [chat-delivery](../chat-delivery/SKILL.md) to connect threads,
   messages and source actions to the product API, and [chat-voice](../chat-voice/SKILL.md)
   when it takes spoken input.
4. **Write and run the browser journey.** Use [frontend-e2e](../frontend-e2e/SKILL.md).
   Extend the checked-in spec in the same change. Verify the user-visible result and recovery
   on the intended devices. Use [frontend-audit](../frontend-audit/SKILL.md) to inspect captures,
   fix defects at their source and record the retest. A missing endpoint or untested hardware
   capability remains an explicit gap in the report.
5. **Update consumers.** When the change alters accepted design decisions, follow
   [design-system-apply](../design-system-apply/SKILL.md) for token, mark and font propagation.
   When it changes the jury scenario, update the affected README screenshot, demo instructions,
   deck or handout through that material's skill. Link the tested route and evidence in the
   handoff. Name which consumers were affected and which checks ran.
