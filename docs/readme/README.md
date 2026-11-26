# README graphics

The banner, buttons, badges and footer mark have `*.light.png` and `*.dark.png` variants. The
README selects a file using GitHub's color scheme through a `<picture>` element. The browser
renders [the artwork](../../presentation/readme/assets.html) with the product's tokens, fonts
and symbol.

| Change | Source |
| --- | --- |
| Button and badge text, links and accents | `presentation/readme/readme.json` |
| Banner promise | `presentation/readme/assets.html` |
| Color, type and radius | Frontend tokens; run `npm run tokens:export -- --fonts` in `frontend/` |
| Mark | `docs/brand/symbol.svg` or `brand-mark` in `presentation/src/shell.html`; the brochure shares these sources |

Run `npm run readme` in `presentation/`. It renders the images at 2×, updates README button and
badge rows and image dimensions, and applies product colors to Mermaid diagrams in the README and
docs. Check badge numbers against the README results and [evidence](../evidence.md).

[Documentation index](../README.md) · [Project README](../../README.md)
