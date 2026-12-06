import { FOLDS, PAPERS } from "./geometry.mjs"

const fail = (message) => {
  throw new Error(`brochure: ${message}`)
}
const nonempty = (value) => typeof value === "string" && value.trim().length > 0
const httpUrl = (value) => {
  try {
    return ["http:", "https:"].includes(new URL(value).protocol)
  } catch {
    return false
  }
}

function validateCopy(locale) {
  if (!locale || typeof locale.template !== "boolean" || !locale.ui || !locale.content)
    fail(`invalid ru dictionary`)
  const copy = locale.content
  if (!nonempty(copy.coverTitle) || !nonempty(copy.qrPlaceholder))
    fail(`ru requires cover and QR labels`)
  if (!Array.isArray(copy.technicalNotes) || !copy.technicalNotes.length)
    fail(`ru requires technical notes`)
  if (!Array.isArray(copy.diagrams?.evidence?.rows) || !copy.diagrams.evidence.rows.length)
    fail(`ru requires print verification rows`)
  for (const key of ["beforeSteps", "afterSteps"]) {
    const items = copy.diagrams?.business?.[key]
    if (!Array.isArray(items) || !items.length || !items.every(nonempty)) fail(`ru requires ${key}`)
  }
  for (const [key, value] of Object.entries(locale.ui))
    if (!nonempty(value)) fail(`empty UI string: ${key}`)
  if (!nonempty(locale.ui.paper)) fail("paper label is required")
}

export function validateConfig(config, locales, strict = false) {
  if (!config || typeof config !== "object") fail("content.json must be an object")
  if (typeof config.draft !== "boolean") fail("draft must be a boolean")
  if (!FOLDS.includes(config.defaultFold)) fail("defaultFold must be gate, z or half")
  if (!Object.hasOwn(PAPERS, config.defaultPaper)) fail("defaultPaper must be A4 or A3")
  if (!Number.isFinite(config.gateInsetMm) || config.gateInsetMm < 0 || config.gateInsetMm > 3)
    fail("gateInsetMm must be between 0 and 3")
  if (config.productName !== null && !nonempty(config.productName))
    fail("productName must be a nonempty string or null")
  if (!nonempty(config.teamName)) fail("teamName is required")
  if (!config.links || !config.assets) fail("links and assets are required")
  for (const key of ["solution", "code"]) {
    if (config.links[key] !== null && !httpUrl(config.links[key]))
      fail(`links.${key} must be an http(s) URL or null`)
  }
  if (!httpUrl(config.links.team)) fail("links.team requires the team website")
  for (const key of ["productMark", "teamMark", "productImage"]) {
    if (config.assets[key] !== null && !nonempty(config.assets[key]))
      fail(`assets.${key} must be a local path or null`)
  }
  validateCopy(locales.ru)
  if (!strict) return
  if (config.draft)
    fail("draft content cannot be released; set draft=false after replacing the template")
  if (locales.ru.template) fail("replace the Russian dictionary, then set template=false")
  if (!config.links.solution || !config.links.code)
    fail("solution and source code URLs are required for release")
  if (config.productName === "PROJECT") fail("replace productName before release")
  if (
    /\{\{|\[NEED |example\.(com|org)|localhost|127\.0\.0\.1/i.test(
      JSON.stringify({ config, locales }),
    )
  )
    fail("unresolved placeholder or non-public URL in release content")
}
