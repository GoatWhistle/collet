import fs from "node:fs"
import path from "node:path"
import { validateConfig } from "../brochure/configuration.mjs"
import { escapeHtml } from "../brochure/markup.mjs"
import { REPO, ROOT } from "./assemble.mjs"
import { cssWithAssets, localFonts, prepareAssets } from "./brochure-assets.mjs"

export const BROCHURE_DIR = path.join(ROOT, "brochure")
export const BROCHURE_OUT = path.join(ROOT, "dist", "brochure")
export const BROCHURE_HTML = path.join(BROCHURE_OUT, "index.html")
export const PRODUCT_LOCALE = path.join(
  REPO,
  "frontend",
  "src",
  "shared",
  "i18n",
  "locales",
  "ru",
  "common.json",
)

const stylesheets = [
  "tokens.css",
  "viewer.css",
  "stage.css",
  "diagrams.css",
  "panels.css",
  "cover.css",
  "gate-panels.css",
  "z-panels.css",
  "print.css",
]
const browserModules = [
  "geometry.mjs",
  "preview-fit.mjs",
  "markup.mjs",
  "fold-art.mjs",
  "sheet-map.mjs",
  "diagrams.mjs",
  "icons.mjs",
  "panel-content.mjs",
  "gate-panels.mjs",
  "z-panels.mjs",
  "panels.mjs",
  "viewer-render.mjs",
  "viewer.mjs",
]

const read = (file) => fs.readFileSync(file, "utf8")
const json = (file) => JSON.parse(read(file))

function inlineBrowserModules() {
  const namedImport = /^import\s*\{[\w,\s]*\}\s*from\s*["']\.\/[\w-]+\.mjs["'];?[\t ]*\r?$/gm
  return browserModules
    .map((name) =>
      read(path.join(BROCHURE_DIR, name))
        .replace(namedImport, "")
        .replace(/^export /gm, ""),
    )
    .join("\n")
}

export async function buildBrochure({ strict = false } = {}) {
  const config = json(path.join(BROCHURE_DIR, "content.json"))
  const locales = { ru: json(path.join(ROOT, "src", "locales", "ru", "brochure.json")) }
  validateConfig(config, locales, strict)
  if (config.productName === null) {
    const name = json(PRODUCT_LOCALE).app?.name
    if (typeof name !== "string" || !name.trim())
      throw new Error(`brochure: missing app.name in ${PRODUCT_LOCALE}`)
    config.productName = name
  }
  const prepared = await prepareAssets(config, strict)
  const tokens = cssWithAssets(path.join(ROOT, "src", "core", "css", "tokens.css"))
  const fonts = /@font-face/.test(tokens) ? "" : localFonts()
  const styles = [
    fonts,
    tokens,
    ...stylesheets.map((name) => cssWithAssets(path.join(BROCHURE_DIR, name))),
  ].join("\n")
  const data = { config, locales, ...prepared }
  const serialized = JSON.stringify(data).replace(/</g, "\\u003c")
  const html = `<!doctype html>
<html lang="ru" data-theme="light">
  <head>
    <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${escapeHtml(locales.ru.ui.title)}</title>
    <style>${styles}</style><style id="page-size"></style>
  </head>
  <body>
    <div id="app"></div>
    <script>window.BROCHURE_DATA=${serialized}</script>
    <script type="module">${inlineBrowserModules()}</script>
  </body>
</html>`
  fs.mkdirSync(BROCHURE_OUT, { recursive: true })
  fs.writeFileSync(BROCHURE_HTML, html)
  return { html, config, locales, ...prepared }
}
