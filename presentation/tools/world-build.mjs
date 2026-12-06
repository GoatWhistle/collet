import fs from "node:fs"
import path from "node:path"
import { build } from "esbuild"
import { ROOT } from "./assemble.mjs"

const FRONTEND = path.resolve(ROOT, "..", "frontend")
const SOURCE = path.join(ROOT, "world")
const OUT = path.join(ROOT, "src", "core", "js", "world.js")
const SHIM = path.join(SOURCE, "three-index.ts")
const CLOCK_WARNING = "warn( 'Clock: This module has been deprecated. Please use THREE.Timer instead.' );"

const alias = {
  name: "frontend-alias",
  setup(builder) {
    builder.onResolve({ filter: /^@\/components\/three$/ }, () => ({ path: SHIM }))
    builder.onLoad({ filter: /three[\\/]build[\\/]three\.core\.js$/ }, async (args) => ({
      contents: fs.readFileSync(args.path, "utf8").replace(CLOCK_WARNING, ""),
      loader: "js",
    }))
    builder.onResolve({ filter: /^@\// }, async (args) => {
      const target = path.join(FRONTEND, "src", args.path.slice(2))
      return builder.resolve(`./${path.relative(args.resolveDir, target).split(path.sep).join("/")}`, {
        kind: args.kind,
        resolveDir: args.resolveDir,
      })
    })
  },
}

const result = await build({
  entryPoints: [path.join(SOURCE, "main.tsx")],
  bundle: true,
  format: "iife",
  platform: "browser",
  target: "es2022",
  minify: true,
  legalComments: "none",
  jsx: "automatic",
  nodePaths: [path.join(FRONTEND, "node_modules")],
  define: { "process.env.NODE_ENV": '"production"' },
  logOverride: { "unsupported-directive": "silent" },
  plugins: [alias],
  write: false,
})

const code = result.outputFiles[0].text.replace(/<\/script/gi, "<\/script")
fs.writeFileSync(OUT, code)
console.log(`${path.relative(ROOT, OUT)} ${(code.length / 1024).toFixed(0)} KB`)
