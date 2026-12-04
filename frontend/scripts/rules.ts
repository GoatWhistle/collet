import { readdirSync, readFileSync, statSync } from "node:fs"
import { join, relative, resolve } from "node:path"

const root = resolve(import.meta.dirname, "..")
const src = join(root, "src")
const MAX_LINES = 250
const MAX_FILES = 20
const EXEMPT = ["src/lib/api/schema.gen.ts", "src/components/ui/"]
const CODE = /\.(ts|tsx|css)$/
const COMMENT = /(^|\s)\/\/(?!\s*(biome-ignore|@ts-expect-error))|\/\*/
const CYRILLIC = /[Ѐ-ӿ]/
const FETCH = /\bfetch\(/

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? walk(path) : [path]
  })
}

const problems: string[] = []
const files = walk(src).map((path) => relative(root, path))
const exempt = (path: string) => EXEMPT.some((prefix) => path.startsWith(prefix))

for (const path of files) {
  if (exempt(path)) continue
  const text = readFileSync(join(root, path), "utf8")
  if (CODE.test(path)) {
    const lines = text.split("\n").length
    if (lines > MAX_LINES) problems.push(`${path}: ${lines} lines, limit ${MAX_LINES}`)
    text.split("\n").forEach((line, index) => {
      if (COMMENT.test(line.replace(/"[^"]*"|`[^`]*`|'[^']*'/g, "")) && !line.includes("://"))
        problems.push(`${path}:${index + 1}: comment`)
    })
    if (!path.includes("lib/api/") && !path.includes("app/api/") && FETCH.test(text))
      problems.push(`${path}: fetch outside lib/api`)
  }
  if (!path.startsWith("src/lib/i18n/locales/ru/") && CYRILLIC.test(text))
    problems.push(`${path}: Cyrillic outside the ru dictionaries`)
}

const folders = new Map<string, number>()
for (const path of files) {
  if (exempt(path) || !CODE.test(path)) continue
  const folder = path.slice(0, path.lastIndexOf("/"))
  folders.set(folder, (folders.get(folder) ?? 0) + 1)
}
for (const [folder, count] of folders)
  if (count > MAX_FILES) problems.push(`${folder}: ${count} files, limit ${MAX_FILES}`)

const ru = JSON.stringify(Object.keys(flatten("ru")).sort())
const en = JSON.stringify(Object.keys(flatten("en")).sort())
if (ru !== en) problems.push("ru and en dictionaries have different keys")

function flatten(locale: string): Record<string, unknown> {
  const dir = join(src, "lib/i18n/locales", locale)
  const out: Record<string, unknown> = {}
  const visit = (prefix: string, node: unknown) => {
    if (typeof node === "object" && node !== null && !("one" in node && "other" in node))
      for (const [key, value] of Object.entries(node)) visit(`${prefix}.${key}`, value)
    else out[prefix] = node
  }
  for (const name of readdirSync(dir))
    visit(name.replace(".json", ""), JSON.parse(readFileSync(join(dir, name), "utf8")))
  return out
}

if (problems.length > 0) {
  for (const problem of problems) console.error(problem)
  process.exit(1)
}
console.log(`rules: ${files.length} files checked`)
