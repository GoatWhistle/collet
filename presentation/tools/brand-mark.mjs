import fs from "node:fs"
import path from "node:path"
import { REPO, SRC } from "./assemble.mjs"

export function readBrandMark() {
  const symbol = path.join(REPO, "assets", "brand", "symbol.svg")
  if (fs.existsSync(symbol)) return fs.readFileSync(symbol, "utf8").trim()
  const shell = fs.readFileSync(path.join(SRC, "shell.html"), "utf8")
  const mark = /<template id="brand-mark">\s*([\s\S]*?)\s*<\/template>/.exec(shell)?.[1]
  if (!mark)
    throw new Error(
      "brand mark is missing from assets/brand/symbol.svg and presentation/src/shell.html",
    )
  return mark
}
