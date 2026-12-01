---
name: product-design-system
description: "Use at hackathon kickoff or when revising a product's visual system to produce its design specification and a reviewable proposal."
---

# Specify the product design system

Take the jury's P0 scenario from [hack-kickoff](../hack-kickoff/SKILL.md), the vocabulary from
`docs/glossary.md`, the actual product surfaces and the user's visual references. Open
`frontend/AGENTS.md`, `frontend/PRODUCT.md`, `frontend/DESIGN.md` and the current token and UI sources.
Establish what already has user approval, including a supplied mark or an inherited system.
Apply the [team's visual anti-patterns](../../frontend/PRODUCT.md#anti-references) to the
proposal and its rendered P0 screen. Keep the numbered reference when filling in the product brief.
An incomplete brief can support a provisional foundation. Mark assumptions that would change the P0
screen and revisit those decisions when the brief arrives.

## Make the direction specific

1. Identify the person, the object they work on, the decision they make and what they must see
   to trust the result. Write that job and the device/context into `frontend/PRODUCT.md`.
2. Start with the user's selected source. For a Refero page use
   [refero-style](../refero-style/SKILL.md) in proposal mode. An explicitly supplied identity,
   existing system or design file can be the source instead. If a choice is outstanding, keep
   working on vocabulary, screen hierarchy and states; mark visual choices as provisional.
3. Use [frontend-design](../frontend-design/SKILL.md) to compose the actual P0 screen. Choose
   the element that deserves prominence, the information that can recede and a visual treatment
   that follows from the work. Test with representative names, units, labels and evidence.
   Cover the mark and change the product name: the main screen should still reveal the subject.
   Record one tempting generic treatment you discarded and the task-specific reason.
   Choose a representative hard case early: two readings disagree, a time slot overlaps, or
   a source is missing. Draw the visual relationship the user needs to understand (for example,
   aligned event and measurement times). Test whether the same composition works with sparse
   data and a long localized label. Let this example set the scale, spacing and emphasis.
4. Apply the local frontend workflows: `impeccable` for composition and critique,
   `ui-ux-pro-max` for interaction and accessibility, `animate` for transitions that convey state.
   Reuse the existing brand kit or use the gallery stage of `brand-identity` for a new mark.
   When the product includes a conversation, use [chat-design](../chat-design/SKILL.md)
   to choose its placement and put a representative exchange in the working catalog.
   A source choice or a favourite logo settles that choice only.
5. Use [motion-spec](../motion-spec/SKILL.md) to fill the interaction timelines in the design
   document. Specify the actual page, theme, locale and domain transitions that the reviewer
   can trigger, with resolved times, moving surfaces, interruptions and reduced motion.

## Deliver the specification and review

Create `frontend/DESIGN.md` if missing; otherwise complete its existing sections. Use the
[coverage guide](references/coverage.md) to decide what to draw, what needs a working example
and which domain families are outside this brief. Capture one real reason and one inspectable
example per material decision. The document explains roles and behavior. Exact candidate
values live in the review stylesheet under `work/design/`, keyed by the production token names.

For a new system the document is a proposal. When revising an approved system, keep the
accepted specification intact and write the candidate to `work/design/proposed-DESIGN.md`.
Keep the reviewed stylesheet, artwork, catalog and captures identifiable by revision (a saved
directory or existing Git revision suffices). Update the revision when reviewable behavior changes.
Give the candidate and its catalog the same revision identifier. Link the source, relevant
catalog sections and any open decisions from the candidate. Record review status in
`context/SESSION.md` so another session can resume.

Continue with [design-system-catalog](../design-system-catalog/SKILL.md) in this task. Give the
user the local preview link, the document, the revision and a short route through the consequential
decisions. If the user requests edits, update both artifacts and show the changed examples.
When the user accepts the system, record their words, approved revision and scope, then continue
with [design-system-apply](../design-system-apply/SKILL.md). An existing explicit approval
covering those artifacts counts. If a jury-facing design document is a deliverable, publish its
accepted product decisions in `docs/design-system.md`; the internal review files are stripped
from the submission.
