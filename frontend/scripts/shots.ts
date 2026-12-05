import { mkdirSync } from "node:fs"
import { resolve } from "node:path"
import { chromium } from "@playwright/test"

function option(name: string, fallback: string): string {
  const index = process.argv.indexOf(`--${name}`)
  return index === -1 ? fallback : (process.argv[index + 1] ?? fallback)
}

function list(name: string, fallback: string): string[] {
  return option(name, fallback)
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item !== "")
}

const base = option("base", "http://localhost:5173")
const routes = list("routes", "/")
const widths = list("widths", "375,1440").map(Number)
const locales = list("locales", "ru")
const themes = list("themes", "light") as ("light" | "dark")[]
const wait = Number(option("wait", "2500"))
const out = resolve(import.meta.dirname, "..", option("out", "screenshots"))
const full = process.argv.includes("--full")
const scene = option("scene", "")

function folder(route: string): string {
  const name = route.replace(/^\/+|\/+$/g, "").replace(/[^\w-]+/g, "_")
  return name === "" ? "root" : name
}

const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
})
for (const route of routes)
  for (const theme of themes)
    for (const locale of locales)
      for (const width of widths) {
        const context = await browser.newContext({
          viewport: { width, height: 900 },
          colorScheme: theme,
        })
        await context.addInitScript(
          (choice) => {
            window.localStorage.setItem("locale", choice.language)
            window.localStorage.setItem("theme", choice.scheme)
            if (choice.scene !== "") window.localStorage.setItem("scene", choice.scene)
          },
          { language: locale, scheme: theme, scene },
        )
        const page = await context.newPage()
        const problems: string[] = []
        page.on("pageerror", (error) => problems.push(error.message))
        page.on("console", (message) => {
          if (message.type() === "error") problems.push(message.text())
        })
        await page.goto(`${base}${route.startsWith("/") ? route : `/${route}`}`, {
          waitUntil: "networkidle",
        })
        await page.waitForTimeout(wait)
        const dir = resolve(out, folder(route))
        mkdirSync(dir, { recursive: true })
        await page.screenshot({
          path: resolve(dir, `${width}-${locale}-${theme}.png`),
          fullPage: full,
        })
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        )
        console.log(
          `${route} ${width} ${locale} ${theme} overflow=${overflow} ${problems.slice(0, 3).join(" | ") || "ok"}`,
        )
        await context.close()
      }
await browser.close()
