# Product

## Register

product

## Users

Process engineers in a machining shop and the hackathon jury acting as them. They sit at a desktop
next to the CAD workstation, open the tool when a new part arrives with a STEP model, requirements
and a task, and need a defensible machining route before the batch is planned. They also reopen a
run when a machine goes down and the route has to change.

## Product Purpose

The product turns a STEP model, a requirements table and a task into a route card: which CNC
machine does which operation in which order, with transitions, tools, cutting modes, control and a
failure forecast for each machine. Success: the engineer starts a run, reads the route in under a
minute, opens any operation to see the source rows behind it, switches a machine off and sees what
changed. Final approval and the answers to the generated questions stay with the engineer.

## Brand Personality

Exact, traceable, calm. Copy is short and names objects the way the shop does (operation, machine,
transition, setup). The accent carries action and the current selection; warning colour marks only
what needs a human decision (high risk, blocked operation, open question).

## Anti-references

This table is the one list of visual and copy anti-patterns for the product, its deck and its
handouts; other documents link here instead of repeating it. Use these rules when designing a
screen, reviewing its working preview and adapting the starter to a hackathon. The numbers are
stable IDs for reviews. A name in backticks is the `npm run rules` check that enforces the row. Apply each rule to the surface it
describes. A pricing rule applies to a pricing page, for example. Keep a functional resize handle
where the user can actually drag a boundary.

| Ref | Pattern to avoid | What to build or verify |
| --- | --- | --- |
| 1 | Gradients, including gradient text | Separate areas with changes in tone, spacing or an edge. `no-gradients` |
| 2 | Stock Lucide pictograms throughout the UI | Use the product's own symbols for its objects and actions. Use text when it communicates the action better. |
| 3 | A pure white page canvas | Choose a deliberate ground for the workspace and check the contrast of text and controls against it. |
| 4 | Rainbow palettes | Assign a purpose to each accent and keep status colours consistent. |
| 5 | Shadows on every surface | Reserve elevation for an actual overlap. Let adjacent content share a plane. |
| 6 | Three interchangeable cards in a row | Lay out the objects according to how people read, compare or act on them. |
| 7 | Emoji, or characters that imitate icons (→ ✓ ✗ ▶) | Use a word or `Icon` with an accessible name. `no-emoji`, `symbol-glyphs` |
| 8 | Liquid glass | Use legible, opaque controls over content. |
| 9 | Long dashes, middle dots or pipes in copy or as separators | Write short sentences. Give labels and values their own elements. A short dash only in numeric ranges. `text-separators` |
| 10 | Inter, Geist or Grotesk chosen by habit | Choose type using actual product names, Cyrillic, numbers and reading sizes. Starter fonts are provisional. |
| 11 | A decorative stripe down the side | Convey selection and errors through the control or message itself. `no-side-stripe` |
| 12 | Fabricated testimonials | Use attributed feedback with permission or omit the testimonial. |
| 13 | Bento grids | Build the hierarchy around the user's next decision and the evidence it needs. |
| 14 | A decorative terminal window | Show the working UI. Show a terminal when users actually enter commands or inspect its output. |
| 15 | “It’s not X, it’s Y” copy and generic phrases | State what the person can do and what changes, with specific nouns and numbers. |
| 16 | Checkmark feature lists | Show the capability in the product or use plain, specific list items. |
| 17 | Three stock pricing tiers | Present the actual offer and its terms. Include tiers only when those options exist. |
| 18 | No live demo | Provide a working entry point to the main task, with a result the visitor can inspect. |
| 19 | The same radius applied to every component | Choose geometry by function. For chat, use soft message bubbles with a tighter corner facing the speaker and keep tables aligned within the reply. |
| 20 | Violet on black as a default identity | Derive dark surfaces and their action colour from the product identity. |
| 21 | Missing loading skeletons | For a genuine wait, reserve the final layout and show a matching placeholder. Render immediately available content immediately. |
| 22 | Blurred decorative orbs | Give the space to the product, its data or its subject. |
| 23 | Dotted grid wallpaper | Show a grid where it supplies a scale or helps position an object. |
| 24 | Sparkle badges or AI icons | Name the operation, use the product mark or show the resulting change. |
| 25 | Arrows moving on a loop | Use a stable affordance. Animate feedback in response to an action or state change. |
| 26 | No clear offer | At entry, show who can do what and give them an actionable next step. On a task screen, make that action discoverable. |
| 27 | Neon accents and glow | Establish emphasis through contrast, weight and position. |
| 28 | Indistinct pastel palettes | Choose distinguishable values for text, controls, data and background. Check the combination in use. |
| 29 | KPI tiles for the sake of tiles: a big number and a caption with no conclusion | Pair a figure with what it means for the decision and its source. |
| 30 | A narrow centred column with empty margins on a wide screen | Fill the width with the task's own structure; cap only prose and single fields. `page-width` |
| 31 | Caps-lock eyebrows above every section, numbering 01, 02, 03 without a real sequence | Use the heading itself; number only real steps. |
| 32 | The same entrance on every section, motion that communicates nothing | Animate a state change the user caused or needs to notice. |
| 33 | A paragraph of explanation where a data component would do | Show the product's data component with the evidence. |

### Project anti-references

- A spreadsheet dump of the route card with no link to the model or the source rows: the engineer
  cannot check why a machine was chosen.
- An agent "chat log" instead of results: the handoffs must be visible as structured data.

## Design Principles

1. **Every value has a source.** A mode, a tool or a machine choice links to its row in A02, A05,
   A06 or the forecast; no unexplained numbers.
2. **Change is the story.** After a condition change the screen shows what moved and why, not a
   fresh route to compare by eye.
3. **No dead ends.** Every empty, error and long-running state explains itself and offers the next
   step.
4. **Data is the main visual.** A dedicated data component beats a paragraph of explanation.

## Accessibility & Inclusion

WCAG 2.2 AA: text contrast at least 4.5:1 and UI parts 3:1 in both themes, full keyboard control,
always visible focus, touch targets of 44px. State is never conveyed by colour alone: an icon, text
or shape goes with it. `prefers-reduced-motion` softens motion instead of removing feedback. The
interface is Russian by default and fully English on switch; numbers, dates and money follow the
locale. The stand works offline on a laptop with a local backend.
