import { mkdir, writeFile } from "node:fs/promises"
import { createRequire } from "node:module"
import { join, resolve } from "node:path"
import { parseArgs } from "node:util"

async function reviewPage(browser, axeScript, url, width, out, scope, phone) {
  const viewport = { width, height: 900 }
  const context = await browser.newContext({ ...phone, viewport, screen: viewport })
  const page = await context.newPage()
  const errors = []
  page.on("pageerror", (error) => errors.push(error.message))
  try {
    const response = await page.goto(url, { waitUntil: "load" })
    if (!response?.ok()) throw new Error(`Catalog returned HTTP ${response?.status()}: ${url}`)
    if (scope) await page.locator(scope).first().waitFor({ state: "visible" })
    await page.evaluate(() => document.fonts.ready)
    const layout = await page.evaluate(
      (expectedWidth) => ({
        language: document.documentElement.lang,
        theme: document.documentElement.dataset.theme ?? null,
        touch: navigator.maxTouchPoints > 0,
        embeddedFrames: document.querySelectorAll("iframe").length,
        overflow: Math.max(0, document.documentElement.scrollWidth - expectedWidth),
        brokenImages: Array.from(document.images)
          .filter((image) => image.currentSrc && image.complete && image.naturalWidth === 0)
          .map((image) => image.currentSrc),
      }),
      width,
    )
    const screenshot = `viewport-${width}.png`
    await page.screenshot({ path: join(out, screenshot), animations: "disabled", scale: "css" })
    await page.addScriptTag({ path: axeScript })
    const findings = await page.evaluate(async (selector) => {
      const { violations } = await window.axe.run(selector ?? document, {
        iframes: false,
        resultTypes: ["violations"],
        runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
      })
      return violations.map(({ id, impact, nodes }) => ({
        id,
        impact,
        targets: nodes.map((node) => node.target),
      }))
    }, scope)
    const passed =
      !errors.length && !layout.overflow && !layout.brokenImages.length && !findings.length
    return { width, ...layout, screenshot, errors, findings, passed }
  } finally {
    await context.close()
  }
}

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      out: { type: "string", default: "work/design/review" },
      widths: { type: "string", default: "375,1440" },
      scope: { type: "string" },
    },
  })
  if (positionals.length !== 1)
    throw new Error(
      "Usage: review.mjs <catalog-url> [--widths 375,1440] [--out directory] [--scope selector]",
    )
  const url = new URL(positionals[0])
  if (!["http:", "https:"].includes(url.protocol))
    throw new Error("Open the catalog through its HTTP preview")
  const widths = [...new Set(values.widths.split(",").map(Number))]
  if (widths.some((width) => !Number.isSafeInteger(width) || width < 1))
    throw new Error("Widths must be positive integers")
  const out = resolve(values.out)
  const fromFrontend = createRequire(resolve("frontend/package.json"))
  const { chromium, devices } = fromFrontend("@playwright/test")
  const axeScript = createRequire(fromFrontend.resolve("@axe-core/playwright")).resolve(
    "axe-core/axe.min.js",
  )
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH })
  try {
    await mkdir(out, { recursive: true })
    const checks = []
    for (const width of widths) {
      const phone = width <= 480 ? devices["Pixel 7"] : undefined
      checks.push(await reviewPage(browser, axeScript, url.href, width, out, values.scope, phone))
    }
    const report = join(out, "report.json")
    const result = { url: url.href, accessibilityScope: values.scope ?? "document", checks }
    await writeFile(report, `${JSON.stringify(result, null, 2)}\n`)
    process.stdout.write(`${report}\n`)
    if (!checks.every((check) => check.passed)) process.exitCode = 1
  } finally {
    await browser.close()
  }
}

main().catch((error) => {
  console.error(error.message)
  process.exitCode = 1
})
