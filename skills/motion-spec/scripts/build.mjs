import { mkdir, readFile, writeFile } from "node:fs/promises"
import { dirname, resolve } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { parseArgs } from "node:util"

const root = fileURLToPath(new URL("../../../", import.meta.url))
const assets = new URL("../assets/", import.meta.url)
const tokens = new URL("../../../frontend/src/shared/styles/tokens/", import.meta.url)
const read = (base, file) => readFile(new URL(file, base), "utf8")

export async function renderExample(override) {
  const styles = await Promise.all(
    ["palette", "semantic", "radius", "typography", "motion"].map((name) =>
      read(tokens, `${name}.css`),
    ),
  )
  if (override) styles.push(await readFile(override, "utf8"))
  styles.push(await read(assets, "example.css"))
  const template = await read(assets, "example.html")
  const script = await read(assets, "example.js")
  return template.replace("{{STYLES}}", () => styles.join("\n")).replace("{{SCRIPT}}", () => script)
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const { values } = parseArgs({ options: { css: { type: "string" }, out: { type: "string" } } })
  const out = resolve(values.out ?? resolve(root, "work/design/motion/index.html"))
  const html = await renderExample(values.css)
  await mkdir(dirname(out), { recursive: true })
  await writeFile(out, html)
  process.stdout.write(`${out}\n`)
}
