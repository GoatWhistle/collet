import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"
import { pathToFileURL } from "node:url"
import { launch } from "./browser.mjs"
import { buildBrochure, BROCHURE_HTML, BROCHURE_OUT } from "./brochure-build.mjs"
import { REPO } from "./assemble.mjs"
import { FOLDS, PAPERS, printSize } from "../brochure/geometry.mjs"

const built = await buildBrochure()
const screenshots = path.join(REPO, ".impeccable", "review", "brochure")
fs.mkdirSync(screenshots, { recursive: true })
const browser = await launch()
const errors = []
const requests = []
let cases = 0

async function overflow(page, label) {
  const problems = await page.locator(".print-page .panel-body").evaluateAll((nodes) =>
    nodes.flatMap((node) => {
      const role = node.closest("[data-role]").dataset.role
      const r = node.getBoundingClientRect()
      const out = []
      if (node.scrollHeight > node.clientHeight + 2) out.push(`${role}: vertical overflow`)
      for (const text of node.querySelectorAll("h1,h2,h3,p,strong,.qr-address")) {
        if (text.scrollWidth > text.clientWidth + 2) out.push(`${role}: text width overflow`)
        if (text.getBoundingClientRect().bottom > r.bottom + 2)
          out.push(`${role}: text beyond body`)
      }
      return out
    }),
  )
  assert.deepEqual([...new Set(problems)], [], label)
}

try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
    reducedMotion: "reduce",
  })
  page.on("pageerror", (error) => errors.push(error.message))
  page.on("request", (request) => {
    if (/^https?:/.test(request.url())) requests.push(request.url())
  })
  const load = async (query) => {
    await page.goto(`${pathToFileURL(BROCHURE_HTML).href}?${new URLSearchParams(query)}`)
    await page.waitForFunction(() => document.documentElement.classList.contains("is-ready"))
    await page.evaluate(() => document.fonts.ready)
  }
  for (const fold of FOLDS)
    for (const paper of Object.keys(PAPERS)) {
      await load({ fold, paper })
      await page.emulateMedia({ media: "print" })
      assert.equal(await page.locator(".print-page").count(), 2)
      await overflow(page, `${fold}/${paper}`)
      if (fold === "half") {
        const shift = await page
          .locator(".print-page .half-cover-artwork > svg")
          .evaluate((art) => {
            const box = art.getBBox()
            const mid = new DOMPoint(box.x + box.width / 2, box.y + box.height / 2).matrixTransform(
              art.getScreenCTM(),
            )
            const cover = art.closest(".panel-content").getBoundingClientRect()
            return Math.abs(mid.x - (cover.left + cover.width / 2))
          })
        assert.ok(shift < 1, `${fold}/${paper}: cover artwork centre shifted by ${shift}px`)
      }
      {
        const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true })
        const text = pdf.toString("latin1")
        assert.equal(
          (text.match(/\/Type\s*\/Page\b/g) ?? []).length,
          2,
          "PDF must have exactly two pages",
        )
        const boxes = [...text.matchAll(/\/MediaBox\s*\[\s*0\s+0\s+([\d.]+)\s+([\d.]+)\s*\]/g)]
        assert.equal(boxes.length, 2)
        const expected = printSize(paper, "office")
        for (const box of boxes) {
          assert.ok(Math.abs(Number(box[1]) - (expected.width * 72) / 25.4) < 1)
          assert.ok(Math.abs(Number(box[2]) - (expected.height * 72) / 25.4) < 1)
        }
        fs.writeFileSync(path.join(BROCHURE_OUT, `${fold}-${paper}-ru-office.pdf`), pdf)
      }
      cases++
      await page.emulateMedia({ media: "screen" })
    }
  await load({ fold: "gate", paper: "A4", profile: "press" })
  await page.emulateMedia({ media: "print" })
  const press = await page.pdf({ preferCSSPageSize: true, printBackground: true })
  const pressBoxes = [
    ...press.toString("latin1").matchAll(/\/MediaBox\s*\[\s*0\s+0\s+([\d.]+)\s+([\d.]+)\s*\]/g),
  ]
  assert.equal(pressBoxes.length, 2)
  assert.ok(Math.abs(Number(pressBoxes[0][1]) - (303 * 72) / 25.4) < 1)
  assert.ok(Math.abs(Number(pressBoxes[0][2]) - (216 * 72) / 25.4) < 1)
  await page.emulateMedia({ media: "screen" })
  for (const [width, height] of [
    [1280, 720],
    [1440, 900],
    [2560, 1440],
  ]) {
    await page.setViewportSize({ width, height })
    await load({ fold: "gate", paper: "A4" })
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      true,
      `${width}: page overflow`,
    )
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), "light")
    assert.equal(await page.evaluate(() => document.documentElement.lang), "ru")
    assert.equal(
      await page
        .locator('[data-action="theme"], [data-action="language"], input[type="range"]')
        .count(),
      0,
    )
    assert.equal(await page.locator(".format-description").count(), 0)
    assert.equal(
      await page.locator(".stage-caption, .draft-notice, .print-help, [data-paper]").count(),
      0,
    )
    assert.equal(await page.locator("#stage .dimensions").count(), 1)
    const fill = await page.evaluate(() => {
      const viewer = document.querySelector(".viewer").getBoundingClientRect()
      const stage = document.getElementById("stage").getBoundingClientRect()
      return {
        height: viewer.height,
        viewport: innerHeight,
        stageHeight: stage.height,
        pageHeight: document.documentElement.scrollHeight,
      }
    })
    assert.ok(Math.abs(fill.height - fill.viewport) < 1)
    assert.ok(fill.stageHeight > height - 280)
    assert.ok(fill.pageHeight <= height + 1)
    const small = await page.locator(".viewer button").evaluateAll((nodes) =>
      nodes
        .filter((node) => {
          const r = node.getBoundingClientRect()
          return r.width < 43.5 || r.height < 43.5
        })
        .map((node) => node.textContent.trim() || node.getAttribute("aria-label")),
    )
    assert.deepEqual(small, [], "controls need 44px targets")
    await page.screenshot({
      path: path.join(screenshots, `viewer-${width}-ru-light.png`),
      fullPage: true,
    })
  }
  await page.setViewportSize({ width: 1440, height: 1000 })
  for (const fold of FOLDS) {
    await load({ fold, paper: "A4", open: "0" })
    const brand = page.locator("#stage .cover-name")
    assert.equal(await brand.locator("span").last().textContent(), built.config.productName)
    assert.equal(
      await brand
        .locator(built.assets.productMark ? "img.product-mark" : ".product-mark svg")
        .count(),
      1,
    )
    await page.screenshot({ path: path.join(screenshots, `${fold}-closed.png`), fullPage: true })
    await page.locator('[data-action="turn"]').click()
    await page.screenshot({
      path: path.join(screenshots, `${fold}-closed-back.png`),
      fullPage: true,
    })
    await page.locator('[data-action="turn"]').click()
    await page.locator('[data-action="toggle"]').click()
    assert.equal(await page.evaluate(() => window.BROCHURE_STATE.left), 100)
    await page.screenshot({ path: path.join(screenshots, `${fold}-open.png`), fullPage: true })
    await page.locator('[data-action="turn"]').click()
    assert.equal(await page.evaluate(() => window.BROCHURE_STATE.rotation), 168)
    await page.locator('[data-view="inside"]').click()
    await page.screenshot({ path: path.join(screenshots, `${fold}-inside.png`), fullPage: true })
    await page.locator('[data-view="outside"]').click()
    await page.screenshot({ path: path.join(screenshots, `${fold}-outside.png`), fullPage: true })
  }
  await load({ fold: "gate", paper: "A4" })
  for (const selector of [
    'button[data-fold="z"]',
    'button[data-view="outside"]',
    'button[data-action="toggle"]',
  ]) {
    await page.locator(selector).press("Enter")
    assert.equal(
      await page.locator(selector).evaluate((button) => button === document.activeElement),
      true,
    )
  }
  await load({ fold: "gate", paper: "A4" })
  const stage = await page.locator("#stage").boundingBox()
  await page.mouse.move(stage.x + 25, stage.y + 60)
  await page.mouse.down()
  const drag = await page.evaluate(async () => {
    let buttonChanges = 0
    let worldChanges = 0
    const toggle = document.querySelector('[data-action="toggle"]')
    const world = document.querySelector(".world")
    const buttons = new MutationObserver((records) => {
      buttonChanges += records.length
    })
    const transforms = new MutationObserver((records) => {
      worldChanges += records.length
    })
    buttons.observe(toggle, { childList: true, subtree: true })
    transforms.observe(world, { attributes: true })
    for (let i = 0; i < 120; i++)
      document.getElementById("stage").dispatchEvent(
        new PointerEvent("pointermove", {
          bubbles: true,
          pointerId: 1,
          clientX: 100 + i,
          clientY: 300,
        }),
      )
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    buttons.disconnect()
    transforms.disconnect()
    return { buttonChanges, worldChanges }
  })
  await page.mouse.up()
  assert.equal(drag.buttonChanges, 0)
  assert.equal(drag.worldChanges, 1)
  await load({ fold: "gate", paper: "A4" })
  await page.locator("#stage").focus()
  await page.keyboard.press("ArrowRight")
  assert.equal(await page.evaluate(() => window.BROCHURE_STATE.rotation), 3)
  await page.keyboard.press("Space")
  assert.equal(await page.evaluate(() => window.BROCHURE_STATE.left), 100)
  assert.deepEqual(errors, [], "browser errors")
  assert.deepEqual(requests, [], "standalone viewer must not request network assets")
  console.log(
    `brochure: ${cases} print layouts, 7 two-page PDF checks, desktop controls and offline assets pass`,
  )
  console.log(`screenshots: ${screenshots}`)
} finally {
  await browser.close()
}
