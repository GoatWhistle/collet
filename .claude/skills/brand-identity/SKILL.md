---
name: brand-identity
description: Logo, mark and brand kit for a hackathon product — numbered logo variants in an HTML gallery, size and background tests, the chosen mark exported as SVG wordmark/symbol, favicon and app icon set, OG images, accent colour and voice. Use when the product needs a logo, mark, favicon, brand colours or a brand kit, "лого", "логотип", "фавикон", "бренд", "фирменный стиль".
---

A mark is judged at 16px in a browser tab and at 3 metres on a projector. Design for those two first; everything else follows.

Prerequisite: a chosen name and tagline (`naming`, see `context/naming.md`). Optional helpers: `logo-design`/`design` skills if installed; the default path below needs nothing but hand-written SVG.

## 1. Variants gallery

Build `context/brand/logo-gallery.html` — one self-contained page, no external assets:

- variants are numbered and the numbers persist across series (1–5, then 6–10 develops the favourites, 11–20 refines); never renumber;
- cover every architecture at least once: wordmark, lockup (symbol + word), symbol only, letterform-as-symbol, monogram;
- at least one variant uses the typographic device from `context/naming.md`;
- each variant is shown on light, dark and accent backgrounds, at 16, 32, 64 and 256px, in one colour and inverted;
- a "lives in the product" strip: browser tab with favicon, app header, deck cover, README header;
- a favourites toggle per variant kept in `localStorage`.

Draw on a grid with geometric primitives; strokes and corner radii come from a small set of values. No gradients, no glows, no stock icons, no letters from a font converted without adjustment.

Done: the user has picked one variant by number.

## 2. Export the kit

Record the choice and rationale in `context/brand/brand.md`, then produce:

- `docs/brand/wordmark-light.svg`, `docs/brand/wordmark-dark.svg`, `docs/brand/symbol.svg` — optimized, `viewBox` set, no embedded raster, text converted to paths;
- `frontend/public/`: `favicon.svg` (with a `prefers-color-scheme` variant inside), `favicon.ico` (16/32/48), `apple-touch-icon.png` (180), `icons/icon-192.png`, `icons/icon-512.png`, `icons/icon-maskable-512.png` (safe zone 80%), `site.webmanifest`, `theme-color` meta for both themes;
- OG images 1200×630 in RU and EN (`og-ru.png`, `og-en.png`) rendered from HTML with the product tokens;
- a test or check that every file above exists and the manifest points to real files.

## 3. Colour and voice

- Colours, type and shape come from the style the user picked (skill `refero-style`); the mark uses that palette. Without a picked style: one accent colour that carries meaning, neutrals tinted towards it, danger and success colours only for their meaning. Check 4.5:1 contrast for text in both themes.
- Values go only into `frontend/src/shared/styles/tokens/palette.css` and the semantic layer; then `npm run tokens:export` so the deck matches.
- Voice: three adjectives the product is, three it never is, and two example sentences in each language. Write them into `frontend/PRODUCT.md` (Brand Personality, Anti-references) and colour/type roles into `frontend/DESIGN.md`.

Done: the mark is visible in the app header, tab, README header and deck cover; all three read as one product.
