import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const HERE = path.dirname(fileURLToPath(import.meta.url))
const DECK = path.resolve(HERE, "..")
const REPO = path.resolve(DECK, "..")
const SITE_TOKENS = path.join(REPO, "frontend", "src", "app", "styles", "tokens.css")
const SITE_FONTS = path.join(REPO, "frontend", "node_modules", "@fontsource-variable", "geist", "files")
const CSS_DIR = path.join(DECK, "src", "core", "css")
const FONT_DIR = path.join(CSS_DIR, "fonts")
const BASE = path.join(HERE, "tokens-base.css")
const SUBSETS = [
  ["cyrillic-ext", "U+0460-052F,U+1C80-1C8A,U+20B4,U+2DE0-2DFF,U+A640-A69F,U+FE2E-FE2F"],
  ["cyrillic", "U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116"],
  ["latin-ext", "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF"],
  ["latin", "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"],
]

const fail = (message) => {
  console.error(`tokens export: ${message}`)
  process.exit(1)
}

const block = (text, selector) => {
  const start = text.indexOf(`${selector} {`)
  if (start < 0) fail(`selector ${selector} not found in ${path.relative(REPO, SITE_TOKENS)}`)
  let depth = 0
  for (let i = text.indexOf("{", start); i < text.length; i++) {
    if (text[i] === "{") depth++
    if (text[i] === "}") depth--
    if (depth === 0) return text.slice(text.indexOf("{", start) + 1, i)
  }
  return fail(`unclosed block ${selector}`)
}

const declarations = (body) =>
  [...body.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/g)].map(([, key, value]) => `  ${key}: ${value.replace(/\s+/g, " ").trim()};`)

const ALIASES = [
  "  --surface-base: var(--canvas);",
  "  --surface-raised: var(--surface-1);",
  "  --surface-raised-hover: var(--surface-2);",
  "  --surface-sunken: var(--sunken);",
  "  --surface-selected: var(--surface-3);",
  "  --text-primary: var(--ink);",
  "  --text-secondary: var(--ink-muted);",
  "  --text-muted: var(--ink-subtle);",
  "  --text-accent: var(--signal-ink);",
  "  --text-danger: var(--danger);",
  "  --text-success: var(--success);",
  "  --text-warning: var(--warning);",
  "  --border-subtle: var(--line);",
  "  --border-strong: var(--line-strong);",
  "  --action-primary: var(--signal);",
  "  --action-primary-hover: var(--signal-strong);",
  "  --action-primary-text: var(--signal-foreground);",
  "  --focus-ring: var(--signal);",
  "  --status-success: var(--success);",
  "  --status-warning: var(--warning);",
  "  --status-danger: var(--danger);",
  "  --status-neutral: var(--ink-subtle);",
  "  --accent-200: var(--signal-strong);",
  "  --accent-300: var(--signal);",
  "  --accent-500: var(--signal);",
  "  --accent-600: var(--signal-deep);",
  "  --accent-700: var(--signal-deep);",
  "  --shadow-raised: var(--elevation-2);",
  "  --shadow-float: var(--elevation-3);",
]

const SHARED = [
  '  --font-sans: "Geist Variable", ui-sans-serif, system-ui, sans-serif;',
  '  --font-mono: "Geist Variable", ui-sans-serif, system-ui, sans-serif;',
  "  --radius-sm: 6px;",
  "  --radius-md: 8px;",
  "  --radius-lg: 14px;",
  "  --radius-pill: 9999px;",
  "  --ease-out: cubic-bezier(0.22, 1, 0.36, 1);",
  "  --ease-in-out: cubic-bezier(0.65, 0, 0.35, 1);",
  "  --ease-drawer: cubic-bezier(0.16, 1, 0.3, 1);",
  "  --dur-fast: 140ms;",
  "  --dur-base: 220ms;",
  "  --dur-slow: 360ms;",
]

if (!fs.existsSync(SITE_TOKENS)) fail(`missing ${path.relative(REPO, SITE_TOKENS)}`)
if (!fs.existsSync(SITE_FONTS)) fail("missing Geist font files, run cd frontend && npm ci --silent")
if (!fs.existsSync(BASE)) fail(`missing ${path.relative(REPO, BASE)}`)

const site = fs.readFileSync(SITE_TOKENS, "utf8")
const light = declarations(block(site, ":root"))
const dark = declarations(block(site, ".dark"))

fs.mkdirSync(FONT_DIR, { recursive: true })
for (const name of fs.readdirSync(FONT_DIR)) fs.rmSync(path.join(FONT_DIR, name))
const faces = SUBSETS.map(([subset, range]) => {
  const file = `geist-${subset}-wght-normal.woff2`
  fs.copyFileSync(path.join(SITE_FONTS, file), path.join(FONT_DIR, file))
  return `@font-face {\n  font-family: "Geist Variable";\n  font-style: normal;\n  font-display: swap;\n  font-weight: 100 900;\n  src: url("fonts/${file}") format("woff2-variations");\n  unicode-range: ${range};\n}`
})

const out = [
  faces.join("\n"),
  fs.readFileSync(BASE, "utf8").trim(),
  `:root,\n[data-theme="light"] {\n  color-scheme: light;\n${light.join("\n")}\n${ALIASES.join("\n")}\n}`,
  `[data-theme="dark"] {\n  color-scheme: dark;\n${dark.join("\n")}\n${ALIASES.join("\n")}\n}`,
  `:root {\n${SHARED.join("\n")}\n}`,
].join("\n\n")

fs.writeFileSync(path.join(CSS_DIR, "tokens.css"), out + "\n")
console.log(`tokens.css: ${light.length} light and ${dark.length} dark site tokens, ${faces.length} Geist faces`)
