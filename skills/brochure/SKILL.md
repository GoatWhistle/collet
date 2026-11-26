---
name: brochure
description: "Use when creating, revising or syncing printed jury handouts with the product design system, gate, Z or half folds, an interactive preview and dimensioned PDF output."
---

# Jury brochure

Build a handout a judge can understand while the team speaks, then keep and scan afterwards.
The physical reading sequence determines the content. The sheet is not a reduced slide deck.
Commands below run in `presentation/`; file paths are relative to the repository root.
Maintain this canonical skill in `skills/`; Claude Code and Codex reach the same source through
their existing `.claude/skills/` and `.agents/skills/` aliases.

## Choose the fold

Keep an explicitly chosen fold. When the user leaves it open, choose by the material:

| Format | Use when | Read |
| --- | --- | --- |
| `gate` | Opening two doors should reveal the solution, with technical and business context alongside | [Gate fold](../brochure-gatefold/SKILL.md) |
| `z` | The story benefits from six distinct faces and equal thirds | [Z fold](../brochure-zfold/SKILL.md) |
| `half` | One generous inside spread explains the product better than narrow columns | [Half fold](../brochure-bifold/SKILL.md) |

The three-panel format is an equal-third Z fold. A roll fold is a different construction with
an unequal tuck panel; do not silently exchange them.

## Gather the material

Read `presentation/AGENTS.md`, the relevant brief criteria, `docs/for-jury.md`, the product's
design context and the evidence behind the claims being printed. Reuse the live demo's scenario.
Keep the handout consistent with the deck and stand without changing either unasked.

Identify the product promise, one end-to-end example, the technical distinction, business value,
one supported result and its limitation, team attribution, solution URL and source-code URL.
Missing facts stay explicit in the draft. Do not invent measurements, clients, screenshots,
team biographies or working destinations. A hypothesis is labelled as a hypothesis.

## Author the shared source

- `presentation/brochure/content.json`: draft status, default format and paper,
  `gateInsetMm`, product and team names, `links.solution`, `links.code`, `links.team`, and local
  `assets.productMark`, `assets.teamMark`, `assets.productImage`.
- `presentation/src/locales/ru/brochure.json`: Russian UI strings and editorial content.
  The dictionary's `template` flag describes whether its copy is still the
  generic template; changing a flag is not a substitute for replacing that copy.
- `presentation/src/core/css/tokens.css`: generated product design tokens and local fonts.
  Update the frontend sources, then use the sync step below; keep the export generated.

## Sync product identity

1. After choosing or changing the product's design system, run `npm run brochure:sync`.
   It runs the frontend's `tokens:export -- --fonts` first, then `brochure:check`. Font packages
   come from the frontend's `src/main.tsx` imports. Install the frontend and presentation
   dependencies before syncing; a missing package or contract must fail with its name.
2. Reuse the product symbol in this order: a local `assets.productMark` override in
   `content.json`, `docs/brand/symbol.svg`, then the deck's `brand-mark` template in
   `presentation/src/shell.html`. README graphics use the same resolver. With
   `productName: null`, the cover takes `app.name` from the frontend's Russian common dictionary.
   Asset overrides are repository-local paths relative to
   `presentation/`; check a supplied multicolor mark on the light paper surface.
3. Map the brochure's type, spacing, radius and icon roles to the exported system in
   `presentation/brochure/tokens.css` and its role wrappers. Reuse the product's local vector
   glyphs, icon stroke and size. The paper uses the light `--surface-raised`; text, lines,
   accent and subdued diagram fills use semantic tokens. Keep sheet and panel dimensions,
   fold positions, safe areas and QR zones in millimetres. Changing a visual token must not
   change imposition or physical scale.

Done when the sync checks pass and the cover, inside and back visibly use the current product
type, accent, spacing rhythm and symbol. Inspect all three folds on both sides after a shared
token or asset change; changing only the cover does not complete the sync.

Place the GOATWHISTLE name and `https://goatwhistle.ru` team destination on the team panel only. Use the supplied
team mark from `docs/brand/goatwhistle-original.jpg`. Preserve the original whistling goat,
including its whistle, grey backing and sound waves. The user rejected redraws and approximate
traces; do not claim that the original 640 px JPEG is lossless vector artwork.

## Compose for a physical reader

Use the selected fold's panel map. Give each face one job: invite, demonstrate, explain, prove
or connect. Use a real screen, a useful diagram, a compact comparison or authored typography
alongside short copy. Every visual must explain the mechanism or the result.

Let the central demonstration carry the largest visual. Narrow panels take concise diagrams
and captions, not a newspaper's dense columns. Do not fill missing evidence with decorative
charts. Keep QR codes, captions and important faces away from folds; the cover must still make
sense when closed. A continuous background may cross a fold; a small label should not.
The bundled issue tells the story of the brochure builder itself. For a hack, replace the working
example, technical inputs/outputs and verification rows with the project's own. Supply its actual
screen in `assets.productImage` and rewrite the accompanying caption. Adapt the editorial drawing
in `fold-art.mjs` for covers, `sheet-map.mjs` for imposition or `diagrams.mjs` for the explanation.
The colour comparison strip is
optional (`content.accentCaption`). In the Z fold the worked example carries the demo and the
technical face carries the source code. Gate doors share a single continuous cover illustration.

Review actual-size typography, not only the scaled 3D view. Preserve the product's font roles,
spacing, shapes and icons. Use the frontend design skills for changes to the viewer, and
`humanizer` on finished handout copy.

The viewer and handout are Russian only, light only and desktop only, as explicitly requested.
Keep the viewer focused on fold selection, 3D/inside/outside views, unfold/fold, turn,
pointer or keyboard rotation and printing. Do not add language/theme switches, phone adaptation,
individual fold sliders or a production-settings inspector. Press and proof options belong to CLI.

## Preview and produce

Read [PRINT.md](PRINT.md) before exporting or describing production readiness.

```bash
npm run brochure:sync
npm run brochure:dev
npm run brochure:pdf -- --fold gate --paper A4 --profile office
```

For copy or layout edits with unchanged product tokens and assets, `npm run brochure:check`
rebuilds and verifies the brochure directly.

The standalone viewer is `presentation/dist/brochure/index.html`; the dev server uses port 4174.
Inspect closed, fully open and turned views, plus both flat sides. Confirm the
fold's reading sequence, content fit, image crop, URLs and keyboard controls at desktop widths.
Use `brochure:pdf -- --all` when comparing all supported format and paper combinations.

Once actual content and links replace the template, set `draft` to `false` and the Russian
dictionary's `template` flag to `false`; `npm run brochure:final` applies the strict release checks.
Report the viewer and PDF paths, exact fold/paper/profile, checks actually run,
remaining content slots and whether a physical proof was inspected. Do not call browser output
press-certified or a digital QR check a successful paper scan.
For a design sync, include the check output and capture paths for both sides of every fold;
confirm local fonts, resolved product mark, light paper surface and offline assets.
