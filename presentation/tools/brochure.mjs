import fs from "node:fs"
import http from "node:http"
import path from "node:path"
import { pathToFileURL } from "node:url"
import { launch } from "./browser.mjs"
import {
  buildBrochure,
  BROCHURE_HTML,
  BROCHURE_OUT,
  BROCHURE_DIR,
  PRODUCT_LOCALE,
} from "./brochure-build.mjs"
import { ROOT } from "./assemble.mjs"
import { FOLDS, PAPERS, PROFILES } from "../brochure/geometry.mjs"

const args = process.argv.slice(2)
const command = args[0] ?? "build"
const option = (key, fallback) => {
  const index = args.indexOf(`--${key}`)
  if (index === -1) return fallback
  if (!args[index + 1] || args[index + 1].startsWith("--"))
    throw new Error(`brochure: --${key} needs a value`)
  return args[index + 1]
}
const choice = (key, allowed, fallback) => {
  const value = option(key, fallback)
  if (!allowed.includes(value)) throw new Error(`brochure: --${key} must be ${allowed.join(", ")}`)
  return value
}

async function pdf(build) {
  const paper = choice("paper", Object.keys(PAPERS), build.config.defaultPaper)
  const fold = choice("fold", FOLDS, build.config.defaultFold)
  if (args.includes("--lang"))
    throw new Error("brochure: output is Russian only; --lang is not supported")
  const profile = choice("profile", PROFILES, "office")
  const jobs = args.includes("--all")
    ? FOLDS.flatMap((f) => Object.keys(PAPERS).map((p) => ({ fold: f, paper: p })))
    : [{ fold, paper }]
  const browser = await launch()
  try {
    const page = await browser.newPage()
    const errors = []
    page.on("pageerror", (error) => errors.push(error.message))
    for (const job of jobs) {
      const query = new URLSearchParams({
        ...job,
        profile,
        proof: args.includes("--proof") ? "1" : "0",
      })
      await page.goto(`${pathToFileURL(BROCHURE_HTML).href}?${query}`)
      await page.waitForFunction(() => document.documentElement.classList.contains("is-ready"))
      await page.evaluate(() => document.fonts.ready)
      await page.emulateMedia({ media: "print" })
      const overflow = await page
        .locator(".print-page .panel-body")
        .evaluateAll((nodes) =>
          nodes
            .filter((node) => node.scrollHeight > node.clientHeight + 2)
            .map((node) => node.closest("[data-role]").dataset.role),
        )
      if (overflow.length)
        throw new Error(
          `brochure: content overflows in ${job.fold}/${job.paper}: ${[...new Set(overflow)].join(", ")}`,
        )
      const out = path.join(
        BROCHURE_OUT,
        `${job.fold}-${job.paper}-ru-${profile}${args.includes("--proof") ? "-proof" : ""}.pdf`,
      )
      await page.pdf({
        path: out,
        preferCSSPageSize: true,
        printBackground: true,
        displayHeaderFooter: false,
      })
      console.log(path.relative(ROOT, out))
    }
    if (errors.length) throw new Error(`brochure: browser errors: ${errors.join("; ")}`)
  } finally {
    await browser.close()
  }
}

async function serve() {
  const port = Number(option("port", process.env.BROCHURE_PORT || "4174"))
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("brochure: invalid port")
  let build = await buildBrochure()
  let dirty = false
  const paths = [
    BROCHURE_DIR,
    path.join(ROOT, "src"),
    path.join(ROOT, "..", "assets", "brand"),
    path.dirname(PRODUCT_LOCALE),
  ]
  const watchers = paths.map((dir) =>
    fs.watch(dir, { recursive: true }, () => {
      dirty = true
    }),
  )
  const server = http.createServer(async (req, res) => {
    if (!["/", "/index.html"].includes(new URL(req.url, "http://localhost").pathname)) {
      res.writeHead(404)
      res.end("not found")
      return
    }
    try {
      if (dirty) {
        build = await buildBrochure()
        dirty = false
      }
      res.writeHead(200, {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
      })
      res.end(build.html)
    } catch (error) {
      res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" })
      res.end(error.message)
    }
  })
  server.on("close", () => {
    for (const watcher of watchers) watcher.close()
  })
  server.listen(port, "127.0.0.1", () =>
    console.log(`brochure: http://localhost:${port}/ (reload after source changes)`),
  )
}

try {
  if (command === "serve") await serve()
  else if (["build", "pdf"].includes(command)) {
    const build = await buildBrochure({ strict: args.includes("--strict") })
    console.log(`dist/brochure/index.html${build.config.draft ? " (template draft)" : ""}`)
    if (command === "pdf") await pdf(build)
  } else throw new Error(`brochure: unknown command: ${command}`)
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
