#!/usr/bin/env node
import { mkdirSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"
import { join, resolve } from "node:path"

const DEVICES = {
  small: { width: 360, height: 640 },
  phone: { width: 390, height: 844 },
  large: { width: 430, height: 932 },
  landscape: { width: 844, height: 390 },
  tablet: { width: 768, height: 1024 },
}
const TARGET_MIN = 24
const TARGET_COMFORT = 44
const TEXT_MIN = 12
const INPUT_MIN = 16
const SETTLE_MS = 600

function option(name, fallback) {
  const index = process.argv.indexOf(`--${name}`)
  return index === -1 ? fallback : (process.argv[index + 1] ?? fallback)
}

function list(name, fallback) {
  return option(name, fallback).split(",").map((item) => item.trim()).filter(Boolean)
}

function loadPlaywright() {
  const require = createRequire(join(process.cwd(), "package.json"))
  try {
    return require("@playwright/test")
  } catch {
    try {
      return require("playwright")
    } catch {
      console.error("phone-audit: run it from a folder whose node_modules has @playwright/test (usually frontend/)")
      process.exit(2)
    }
  }
}

async function launch(chromium) {
  for (const channel of [undefined, "chrome", "msedge"]) {
    try {
      return await chromium.launch(channel ? { channel } : {})
    } catch {
      continue
    }
  }
  console.error("phone-audit: no browser found; run `npx playwright install chromium` or install Chrome")
  process.exit(2)
}

function inspect({ targetMin, targetComfort, textMin, inputMin }) {
  const width = window.innerWidth
  const visible = (element) => {
    const rect = element.getBoundingClientRect()
    const style = getComputedStyle(element)
    return rect.width > 0 && rect.height > 0 && style.visibility !== "hidden" && style.display !== "none" && Number(style.opacity) > 0
  }
  const label = (element) => {
    const id = element.id ? `#${element.id}` : ""
    const classes = typeof element.className === "string" && element.className.trim() ? `.${element.className.trim().split(/\s+/).slice(0, 2).join(".")}` : ""
    const name = (element.getAttribute("aria-label") || element.textContent || "").trim().replace(/\s+/g, " ").slice(0, 40)
    return `${element.tagName.toLowerCase()}${id}${classes}${name ? ` "${name}"` : ""}`
  }
  const all = [...document.body.querySelectorAll("*")]
  const overflow = all
    .filter((element) => visible(element) && element.getBoundingClientRect().right > width + 1)
    .filter((element) => !element.parentElement || element.parentElement.getBoundingClientRect().right <= width + 1)
    .filter((element) => !element.closest("[data-scroll-x], .maplibregl-canvas-container, .djs-container, svg"))
    .slice(0, 12)
    .map((element) => `${label(element)} right=${Math.round(element.getBoundingClientRect().right)}`)
  const interactive = [...document.querySelectorAll("a[href], button, input:not([type=hidden]), select, textarea, summary, [role=button], [role=menuitem], [role=tab], [tabindex]:not([tabindex='-1'])")]
    .filter(visible)
    .filter((element) => !element.closest("p, li > p"))
  const targets = interactive
    .map((element) => ({ element, rect: element.getBoundingClientRect() }))
    .filter(({ rect }) => Math.min(rect.width, rect.height) < targetComfort)
  const tinyTargets = targets.filter(({ rect }) => Math.min(rect.width, rect.height) < targetMin).slice(0, 12)
  const smallTargets = targets.filter(({ rect }) => Math.min(rect.width, rect.height) >= targetMin).slice(0, 12)
  const size = ({ element, rect }) => `${label(element)} ${Math.round(rect.width)}x${Math.round(rect.height)}`
  const tinyText = all
    .filter((element) => visible(element) && [...element.childNodes].some((node) => node.nodeType === 3 && node.textContent.trim()))
    .filter((element) => parseFloat(getComputedStyle(element).fontSize) < textMin)
    .filter((element) => !element.closest("svg, .maplibregl-ctrl-attrib, .bjs-powered-by"))
    .slice(0, 12)
    .map((element) => `${label(element)} ${getComputedStyle(element).fontSize}`)
  const inputZoom = [...document.querySelectorAll("input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=hidden]), textarea, select")]
    .filter(visible)
    .filter((element) => parseFloat(getComputedStyle(element).fontSize) < inputMin)
    .slice(0, 12)
    .map((element) => `${label(element)} ${getComputedStyle(element).fontSize}`)
  const hoverUngated = []
  const vhRules = []
  const walk = (rules, gated) => {
    for (const rule of rules) {
      if (rule.cssRules && rule.media) walk(rule.cssRules, gated || /hover\s*:\s*hover/.test(rule.media.mediaText))
      else if (rule.cssRules) walk(rule.cssRules, gated)
      if (!rule.selectorText) continue
      if (!gated && /:hover/.test(rule.selectorText) && /background|color|opacity|transform|border|box-shadow|--wipe/.test(rule.style.cssText)) hoverUngated.push(rule.selectorText.slice(0, 90))
      if (/(^|[^d])100vh/.test(rule.style.cssText)) vhRules.push(rule.selectorText.slice(0, 90))
    }
  }
  for (const sheet of document.styleSheets) {
    try {
      walk(sheet.cssRules, false)
    } catch {
      continue
    }
  }
  const viewport = document.querySelector("meta[name=viewport]")?.getAttribute("content") ?? null
  const fixed = all
    .filter((element) => visible(element) && ["fixed", "sticky"].includes(getComputedStyle(element).position))
    .slice(0, 12)
    .map((element) => {
      const rect = element.getBoundingClientRect()
      return `${label(element)} ${getComputedStyle(element).position} top=${Math.round(rect.top)} bottom=${Math.round(window.innerHeight - rect.bottom)}`
    })
  return {
    scrollWidth: document.documentElement.scrollWidth,
    width,
    overflow,
    tinyTargets: tinyTargets.map(size),
    smallTargets: smallTargets.map(size),
    tinyText,
    inputZoom,
    hoverUngated: [...new Set(hoverUngated)].slice(0, 20),
    hoverUngatedCount: new Set(hoverUngated).size,
    vhRules: [...new Set(vhRules)].slice(0, 10),
    viewport,
    fixed,
  }
}

async function main() {
  const base = option("base", "http://127.0.0.1:5173").replace(/\/$/, "")
  const routes = list("routes", "root").map((route) => (route === "root" ? "/" : `/${route.replace(/^\/+/, "")}`))
  const devices = list("devices", "small,phone,large,landscape").filter((name) => name in DEVICES)
  const out = resolve(option("out", "phone-audit"))
  const scale = Number(option("scale", "2"))
  mkdirSync(out, { recursive: true })
  const { chromium } = loadPlaywright()
  const browser = await launch(chromium)
  const report = []
  let errors = 0
  for (const route of routes) {
    for (const device of devices) {
      const context = await browser.newContext({ viewport: DEVICES[device], deviceScaleFactor: scale, isMobile: true, hasTouch: true })
      const page = await context.newPage()
      const pageErrors = []
      page.on("pageerror", (error) => pageErrors.push(error.message.slice(0, 160)))
      await page.goto(`${base}${route}`, { waitUntil: "networkidle" }).catch((error) => pageErrors.push(String(error).slice(0, 160)))
      await page.waitForTimeout(SETTLE_MS)
      const slug = `${route.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") || "root"}-${device}`
      await page.screenshot({ path: join(out, `${slug}.png`) })
      const result = await page.evaluate(inspect, { targetMin: TARGET_MIN, targetComfort: TARGET_COMFORT, textMin: TEXT_MIN, inputMin: INPUT_MIN })
      const failed = result.scrollWidth > result.width || result.tinyTargets.length > 0 || result.inputZoom.length > 0 || pageErrors.length > 0 || !result.viewport
      if (failed) errors += 1
      report.push({ route, device, ...DEVICES[device], failed, pageErrors, ...result })
      await context.close()
    }
  }
  await browser.close()
  writeFileSync(join(out, "report.json"), `${JSON.stringify(report, null, 2)}\n`)
  for (const entry of report) {
    console.log(`\n${entry.failed ? "FAIL" : "ok  "} ${entry.route} ${entry.device} ${entry.width}x${entry.height}`)
    if (!entry.viewport) console.log("  no <meta name=viewport>")
    if (entry.scrollWidth > entry.width) console.log(`  horizontal scroll: page is ${entry.scrollWidth}px wide\n    ${entry.overflow.join("\n    ")}`)
    for (const [key, title] of [["pageErrors", "page errors"], ["tinyTargets", `targets under ${TARGET_MIN}px`], ["inputZoom", `inputs under ${INPUT_MIN}px (iOS zooms on focus)`], ["smallTargets", `targets under ${TARGET_COMFORT}px`], ["tinyText", `text under ${TEXT_MIN}px`], ["vhRules", "100vh rules (use dvh)"]]) {
      if (entry[key].length) console.log(`  ${title}:\n    ${entry[key].join("\n    ")}`)
    }
    if (entry.hoverUngatedCount) console.log(`  :hover rules outside (hover: hover): ${entry.hoverUngatedCount}, e.g. ${entry.hoverUngated.slice(0, 3).join(" | ")}`)
  }
  console.log(`\nscreenshots and report.json: ${out}`)
  console.log(errors ? `${errors} screen(s) failed` : "no blocking findings")
  process.exit(errors ? 1 : 0)
}

await main()
