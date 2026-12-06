import fs from "node:fs"
import path from "node:path"
import QRCode from "qrcode"
import { REPO, ROOT } from "./assemble.mjs"
import { readBrandMark } from "./brand-mark.mjs"

const MIME_TYPES = {
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ttf": "font/ttf",
}

export function assetUri(file) {
  const absolute = fs.realpathSync(file)
  const base = fs.realpathSync(REPO)
  const relative = path.relative(base, absolute)
  if (relative.startsWith("..") || path.isAbsolute(relative))
    throw new Error(`brochure: asset outside repository: ${file}`)
  const type = MIME_TYPES[path.extname(file).toLowerCase()]
  if (!type) throw new Error(`brochure: unsupported asset type: ${file}`)
  return `data:${type};base64,${fs.readFileSync(absolute).toString("base64")}`
}

export function cssWithAssets(file, seen = new Set()) {
  if (seen.has(file)) return ""
  seen.add(file)
  const dir = path.dirname(file)
  return fs
    .readFileSync(file, "utf8")
    .replace(/@import\s+(?:url\()?\s*["']([^"']+)["']\s*\)?\s*;/g, (_, ref) => {
      if (/^(?:https?:)?\/\//.test(ref)) throw new Error(`brochure: remote CSS import: ${ref}`)
      return cssWithAssets(path.resolve(dir, ref), seen)
    })
    .replace(/url\(\s*["']?([^"')]+)["']?\s*\)/g, (match, ref) => {
      if (/^data:/.test(ref)) return match
      if (/^(?:https?:)?\/\//.test(ref)) throw new Error(`brochure: remote CSS asset: ${ref}`)
      return `url("${assetUri(path.resolve(dir, ref))}")`
    })
}

export function localFonts() {
  return ["inter", "jetbrains-mono"]
    .map((name) => {
      const dir = path.join(REPO, "frontend", "node_modules", "@fontsource-variable", name)
      if (!fs.existsSync(dir))
        throw new Error(
          "brochure: local fonts missing; run npm ci in frontend or export fonts with tokens:export -- --fonts",
        )
      const css = fs.readFileSync(path.join(dir, "index.css"), "utf8")
      const chunks = css.split("@font-face")
      return chunks
        .slice(1)
        .filter((_, i) => /\/\*\s*[\w-]+?-(latin|cyrillic)-wght-normal\s*\*\/\s*$/.test(chunks[i]))
        .map((chunk) => {
          const face = chunk.slice(0, chunk.indexOf("}") + 1)
          return `@font-face${face.replace(/url\(\.\/files\/([\w.-]+)\)/g, (_, file) => `url("${assetUri(path.join(dir, "files", file))}")`)}`
        })
        .join("\n")
    })
    .join("\n")
}

export async function prepareAssets(config, strict = false) {
  const assets = Object.fromEntries(
    Object.entries(config.assets).map(([key, ref]) => {
      if (!ref) return [key, null]
      if (/^[a-z]+:/i.test(ref))
        throw new Error(`brochure: assets.${key} must be a local path relative to presentation/`)
      return [key, assetUri(path.resolve(ROOT, ref))]
    }),
  )
  if (!assets.productMark) assets.projectSymbol = readBrandMark()
  const qrs = {}
  const qrSizes = {}
  for (const [key, url] of Object.entries(config.links)) {
    if (!url) continue
    const matrix = QRCode.create(url, { errorCorrectionLevel: "M" })
    const sizeMm = key === "team" ? 23 : 20
    const moduleMm = sizeMm / (matrix.modules.size + 8)
    qrSizes[key] = { modules: matrix.modules.size, moduleMm }
    if (moduleMm < 0.35) {
      const message = `brochure: ${key} QR is too dense for ${sizeMm} mm; use a shorter URL`
      if (strict) throw new Error(message)
      console.warn(message)
    }
    qrs[key] = (
      await QRCode.toString(url, { type: "svg", errorCorrectionLevel: "M", margin: 4 })
    ).replace("<svg ", '<svg aria-hidden="true" ')
  }
  return { assets, qrs, qrSizes }
}
