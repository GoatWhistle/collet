---
name: design-system-apply
description: "Use when the user has approved a design system or an approved revision must be synchronized into product screens, motion, brand assets and jury materials."
---

# Apply the accepted system

Find the user's approval, its revision and scope in the conversation or `context/SESSION.md`.
Resolve the corresponding design document, catalog, candidate tokens and master assets.
Respect partial approval: a selected logo can be used for the approved brand work; pending
screen or motion changes stay in review. If approval is missing, prepare the mapping and return
the review link through [design-system-catalog](../design-system-catalog/SKILL.md). If the
revision has already been approved for integration, proceed without a second confirmation.

## From specimen to the first working route

1. Compare candidate and current implementation. For each affected decision identify the
   canonical source, its consumers and the check that will reveal drift. A palette change
   affects semantic colors and exported art; a type change also affects line breaks on
   narrow controls, the projector and the printed sheet. Keep unaffected approved work.
2. Promote accepted decisions to `frontend/DESIGN.md` and update the matching product brief.
   With partial approval, merge only those sections and keep the rest pending in the proposal.
   Integrate approved values into the existing token layers under
   `frontend/src/shared/styles/tokens/`. Preserve semantic names used by callers and map both
   supported themes. Load the approved local fonts and their required scripts and weights. Keep exact
   values in the source tokens; keep roles and decision rationale in the document.
3. Follow `frontend/AGENTS.md`. Update existing primitives, state and data components before
   their callers. Implement missing project-specific behavior in the owning entity or feature.
   Wire the jury route through real API responses and proper loading, cancellation, error and
   recovery states. Until an endpoint exists, expose the honest product state and record that
   dependency. Keep catalog fixtures and future concepts in the internal review surface.
4. Use [motion-spec](../motion-spec/SKILL.md) and `animate` to transfer each accepted timeline
   into the owning tokens, keyframes and components. Match the working route to the accepted
   example in the same viewport, theme and locale. Check computed durations, animated
   properties, interruption, exit, focus return and reduced motion on the real product. Carry
   the proven components through the remaining in-scope routes. A second run picks up the
   actual diff and preserves unrelated work and input data.

## Propagate from the sources

| Consumer | Apply and verify |
| --- | --- |
| Product and identity | Install approved master artwork via `brand-identity`. Follow `site-identity` for localized names, browser titles, favicons, manifest, app icons and link cards. Run `npm run brand:assets` in `frontend/` and inspect the tab and rendered cards. |
| Presentation | Export tokens and local fonts with `npm run tokens:export -- --fonts` in `frontend/` before rendering presentation or README assets. Follow `deck-design-sync` to align the deck mark, type, data visual and components. Run `npm run build` in `presentation/` and inspect representative slides at projector scale. |
| README | Use `readme` to update the document's product-facing content and image references where affected. Render diagrams and graphics with `npm run readme` in `presentation/`, then inspect `npm run readme:preview`. Refresh the hero from the actual running product. Keep measured claims tied to evidence. |
| Handouts, when used | Follow `brochure` and the chosen fold. After the shared export run `npm run brochure:check` in `presentation/` (or `npm run brochure:sync` for export plus checks). Inspect both sides, QR quiet zones and print dimensions. Keep the brochure light, Russian and desktop-previewed. |
| Chat, when present | Map the revision onto the `--chat-*` roles recorded in `DESIGN.md`. Inspect the chat preview, which reads `frontend/` tokens by default, or the product route through [chat-review](../chat-review/SKILL.md) in both themes. |
| Other commissioned materials | Apply the same masters to existing thumbnails, video or social images using their own skills when those deliverables are in scope. Keep output local unless the user requests publication. |

## Confirm adoption

Use [frontend-delivery](../frontend-delivery/SKILL.md) on the affected product routes. Extend
the P0 and recovery journeys with [frontend-e2e](../frontend-e2e/SKILL.md), run
`npm run verify:full` in `frontend/` and inspect captures from `npm run shots`.
Check supported devices, languages, themes, keyboard and reduced motion, following the scope of
each surface. Compare rendered product, README and deck against the same approved revision.
Record implementation and verification separately in session state: source revision, updated
consumers, checks actually run, evidence paths and remaining dependency. If only part of the
system shipped, identify the last verified screen and outstanding consumer.
