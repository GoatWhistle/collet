# Product

## Register

product

## Users

{{Who uses {{PRODUCT}}: role, organisation, where they sit and on what device, how often. Name the
job to be done in their words and the moment they open the product. Two to four concrete
sentences, no personas with invented names.}}

## Product Purpose

{{What {{PRODUCT}} does in one sentence, why it exists for these users, and what success looks
like as an observable outcome: "the user does X in under Y minutes and can explain Z". Mention what
the product deliberately leaves to the human.}}

## Brand Personality

{{Three words for the character, then one sentence each on voice and tone. Example shape: "Quiet,
exact, helpful. Copy is plain and short, names things the way users do and never shouts." State
which colour carries action and which carries attention once the palette is chosen.}}

## Anti-references

Use these rules when designing a screen, reviewing its working preview and adapting the starter
to a hackathon. The numbers match the team's reference image. Apply each rule to the surface it
describes. A pricing rule applies to a pricing page, for example. Keep a functional resize handle
where the user can actually drag a boundary.

| Ref | Pattern to avoid | What to build or verify |
| --- | --- | --- |
| 1 | Harsh gradients | Separate areas with changes in tone, spacing or an edge. |
| 2 | Stock Lucide pictograms throughout the UI | Use the product's own symbols for its objects and actions. Use text when it communicates the action better. |
| 3 | A pure white page canvas | Choose a deliberate ground for the workspace and check the contrast of text and controls against it. |
| 4 | Rainbow palettes | Assign a purpose to each accent and keep status colours consistent. |
| 5 | Shadows on every surface | Reserve elevation for an actual overlap. Let adjacent content share a plane. |
| 6 | Three interchangeable cards in a row | Lay out the objects according to how people read, compare or act on them. |
| 7 | Emoji as interface decoration | Use a word or a product pictogram with an accessible name. |
| 8 | Liquid glass | Use legible, opaque controls over content. |
| 9 | Long dashes in interface copy | Write short sentences. Give labels and values their own elements. |
| 10 | Inter, Geist or Grotesk chosen by habit | Choose type using actual product names, Cyrillic, numbers and reading sizes. Starter fonts are provisional. |
| 11 | A decorative stripe down the side | Convey selection and errors through the control or message itself. |
| 12 | Fabricated testimonials | Use attributed feedback with permission or omit the testimonial. |
| 13 | Bento grids | Build the hierarchy around the user's next decision and the evidence it needs. |
| 14 | A decorative terminal window | Show the working UI. Show a terminal when users actually enter commands or inspect its output. |
| 15 | “It’s not X, it’s Y” copy | State what the person can do and what changes. |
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
| 29 | Neon accents and glow | Establish emphasis through contrast, weight and position. |
| 30 | Indistinct pastel palettes | Choose distinguishable values for text, controls, data and background. Check the combination in use. |

### Additional project anti-references

- Generic AI SaaS: gradients and glows for decoration, glassmorphism, sparkle icons, purple-blue
  hero washes, gradient text.
- Grids of identical cards with an icon, a title and a sentence.
- KPI tiles for the sake of tiles: a big number, a caption and a gradient with no conclusion.
- Centred narrow column with empty fields on the sides of a wide screen.
- Caps-lock eyebrows above every section, fake step numbers 01, 02, 03.
- Dashes and middle dots as separators, emoji instead of icons.
- {{Domain-specific anti-reference: the legacy system or competitor screen users already dislike,
  and what exactly is wrong with it.}}

## Design Principles

1. **{{Principle name}}.** {{One sentence on what it means for a screen and what it rules out.}}
2. **{{Principle name}}.** {{Same shape. Strategic, not visual: "show the evidence next to the
   claim", not "use blue".}}
3. **No dead ends.** Every empty, error and long-running state explains itself and offers the next
   step.
4. **Data is the main visual.** A dedicated data component beats a paragraph of explanation.

## Accessibility & Inclusion

WCAG 2.2 AA: text contrast at least 4.5:1 and UI parts 3:1 in both themes, full keyboard control,
always visible focus, touch targets of 44px. State is never conveyed by colour alone: an icon, text
or shape goes with it. `prefers-reduced-motion` softens motion instead of removing feedback. The
interface is Russian by default and fully English on switch; numbers, dates and money follow the
locale. {{Known needs of this audience: field use, low vision, slow networks, shared devices.}}
