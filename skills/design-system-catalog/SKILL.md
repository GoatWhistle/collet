---
name: design-system-catalog
description: "Use when turning a design-system proposal into a browsable component catalog, clickable P0 prototype and evidence for visual approval."
---

# Build the working specimen

Read the candidate identified by [product-design-system](../product-design-system/SKILL.md), its
source references, `frontend/PRODUCT.md`, the token contract and the existing shared components.
Build `work/design/design-system.html` with local assets, or extend the project's existing
review surface and preserve its URL. Keep its authored sources alongside it when a build is
needed. Keep illustrative data inside the catalog. The product and its API continue to report
their actual state.

## Give the review a route

Start on the team's P0 task with a representative object already visible. Provide section links
for direct review of the foundations, controls, domain states, motion and prototype. Use the
[coverage guide](../product-design-system/references/coverage.md) as the inventory. Keep the
visual hierarchy, typography and density of the proposed product. A reviewer can inspect the
underlying roles and states without having to read a manual before trying the main action.

- **Foundations on an object.** Show swatches beside their semantic uses, type in actual
  labels and values, spacing on a real component and elevations in a real overlay. Read
  numbers for swatches, measurements and motion from the candidate CSS. Show the supplied
  logo at app-icon and favicon sizes and in a representative share card.
- **Controls with consequences.** Use functioning, labelled controls with the proposed
  keyboard interactions. Let a validation error retain the input, a tab change the data,
  a menu command update its object and a dismissed sheet return focus. Expose representative
  normal, empty, busy, stale and failed states with a repeatable recovery.
- **Connected prototype.** Take one example from initial selection through the decision
  to its visible result. Keep the entity ID, units, source and user input consistent across
  screens. Include a realistic failure and retry. For mobile products provide a usable
  narrow-screen path with actual navigation and reachable controls; a phone-shaped frame
  alone provides no interaction evidence. Future features get an explicitly labelled concept.
  Use [mobile-first](../mobile-first/SKILL.md) to specify the touch path. Hand its starting
  object, failure and expected result to [frontend-e2e](../frontend-e2e/SKILL.md) for the
  implemented route after approval.
- **Motion.** Use [motion-spec](../motion-spec/SKILL.md) on the prototype's own navigation,
  theme, language and signature action. Show timing from the candidate CSS. Let reviewers
  reverse actions mid-transition and inspect the reduced-motion experience with a draft open.

Inspect the output yourself using [the review procedure](references/review.md). Correct the
findings, then revisit affected sections and the P0 route. Record the revision and tested
conditions in `work/design/review/`. Start the local preview and give the user a working link
to the prototype and any disputed decision, alongside the candidate document. When a visual
system already has user approval for this revision, pass its evidence and scope to
[design-system-apply](../design-system-apply/SKILL.md). A successful browser check records
verification; the user decides approval.
