import assert from "node:assert/strict"
import fs from "node:fs"
import test from "node:test"
import {
  geometry,
  imposedPanels,
  foldAngles,
  printSize,
  FOLDS,
  PAPERS,
} from "../brochure/geometry.mjs"
import { validateConfig } from "../brochure/configuration.mjs"
import { renderPanel } from "../brochure/panels.mjs"
import { previewPoints, previewScale } from "../brochure/preview-fit.mjs"
import { renderDiagram } from "../brochure/diagrams.mjs"

const readJson = (relative) =>
  JSON.parse(fs.readFileSync(new URL(relative, import.meta.url), "utf8"))
const config = readJson("../brochure/content.json")
const locales = { ru: readJson("../src/locales/ru/brochure.json") }
const close = (actual, expected) =>
  assert.ok(Math.abs(actual - expected) < 0.00001, `${actual} differs from ${expected}`)

for (const fold of FOLDS)
  for (const paper of Object.keys(PAPERS)) {
    test(`${fold}/${paper}: both sides cover the physical sheet exactly once`, () => {
      const model = geometry(fold, paper)
      for (const side of ["inside", "outside"]) {
        const panels = imposedPanels(model, side)
        close(panels[0].x, 0)
        close(
          panels.reduce((sum, p) => sum + p.width, 0),
          model.width,
        )
        for (let i = 1; i < panels.length; i++)
          close(panels[i].x, panels[i - 1].x + panels[i - 1].width)
      }
      assert.deepEqual(
        imposedPanels(model, "outside").map((p) => p.index),
        [...model.panels].reverse().map((p) => p.index),
      )
      assert.equal(
        imposedPanels(model, "outside").at(-1).role,
        fold === "half" ? "coverLinks" : "cover",
      )
    })
  }

test("Z thirds and half-fold panels are equal", () => {
  for (const fold of ["z", "half"])
    for (const paper of Object.keys(PAPERS)) {
      const model = geometry(fold, paper)
      for (const p of model.panels) close(p.width, model.width / model.panels.length)
    }
})

test("gate allowance preserves sheet width and creates a double-inset meeting gap", () => {
  const model = geometry("gate", "A4", 1.5)
  close(model.panels[1].width - model.panels[0].width - model.panels[2].width, 3)
  close(
    model.panels.reduce((sum, p) => sum + p.width, 0),
    297,
  )
  assert.throws(() => geometry("gate", "A4", 4), /gateInsetMm/)
})

test("fold directions separate Z mountain and valley from inward gate doors", () => {
  assert.deepEqual(foldAngles("gate", 0), [180, 0, -180])
  assert.deepEqual(foldAngles("z", 0), [180, 0, 180])
  assert.deepEqual(foldAngles("half", 0), [180, 0])
  for (const fold of FOLDS) assert.ok(foldAngles(fold, 100).every((a) => a === 0))
})

test("print dimensions add bleed without scaling the trim size", () => {
  assert.deepEqual(printSize("A4", "office"), { width: 297, height: 210, bleed: 0 })
  assert.deepEqual(printSize("A3", "press"), { width: 426, height: 303, bleed: 3 })
  assert.throws(() => printSize("A5", "office"), /unknown paper/)
  assert.throws(() => geometry("roll", "A4"), /unknown fold/)
})

test("template builds for review but cannot silently pass release validation", () => {
  assert.doesNotThrow(() => validateConfig(config, locales))
  assert.throws(() => validateConfig(config, locales, true), /draft content/)
  const release = structuredClone(config)
  release.draft = false
  assert.throws(() => validateConfig(release, locales, true), /replace the Russian dictionary/)
  const translated = structuredClone(locales)
  translated.ru.template = false
  assert.throws(() => validateConfig(release, translated, true), /URLs are required/)
})

test("invalid links and missing labels fail before rendering", () => {
  const invalid = structuredClone(config)
  invalid.links.code = "javascript:alert(1)"
  assert.throws(() => validateConfig(invalid, locales), /links.code/)
  const mismatched = structuredClone(locales)
  delete mismatched.ru.ui.paper
  assert.throws(() => validateConfig(config, mismatched), /paper label/)
})

test("missing project links never render a fabricated QR destination", () => {
  for (const [fold, role] of [
    ["gate", "links"],
    ["z", "example"],
    ["z", "technical"],
    ["half", "coverLinks"],
  ]) {
    const output = renderPanel(role, locales.ru, config, {}, {}, fold)
    assert.ok(output.includes('class="qr-slot"'))
    assert.equal(output.includes("href="), false)
  }
})

test("team signature uses the configured name with and without a team mark", () => {
  const team = { ...config, teamName: "Paper & Ink" }
  const withMark = renderPanel("team", locales.ru, team, { teamMark: "goat.jpg" }, {})
  assert.ok(withMark.includes('class="team-wordmark">Paper &amp; Ink</div>'))
  const withoutMark = renderPanel("team", locales.ru, team, {}, {})
  assert.equal(withoutMark.match(/Paper &amp; Ink/g)?.length, 1)
})

test("project copy is escaped before HTML rendering", () => {
  const edited = structuredClone(config)
  edited.productName = '<script>alert("x")</script>'
  const output = renderPanel("cover", locales.ru, edited, {}, {})
  assert.ok(output.includes("&lt;script&gt;"))
  assert.equal(output.includes("<script>"), false)
})

test("rotated paper fills the viewport without cropping any panel corner", () => {
  for (const fold of FOLDS)
    for (const openness of [0, 32, 100])
      for (const rotation of [-180, -90, -12, 45, 120])
        for (const tilt of [-60, -9, 60]) {
          const model = geometry(fold, "A4")
          const state = { fold, left: openness, right: openness, rotation, tilt }
          const points = previewPoints(model, state)
          const scale = previewScale(points, 2528, 1182, 2200)
          let edge = 0
          for (const [x, y, z] of points) {
            const depth = 1 - (z * scale) / 2200
            assert.ok(depth > 0)
            const horizontal = Math.abs((x * scale) / depth) / (2528 / 2 - 24)
            const vertical = Math.abs((y * scale) / depth) / (1182 / 2 - 32)
            assert.ok(horizontal <= 1 && vertical <= 1)
            edge = Math.max(edge, horizontal, vertical)
          }
          assert.ok(edge > 0.99)
        }
})

test("gate doors form one cover with a separate destination on each side", () => {
  const linked = structuredClone(config)
  linked.links.solution = "https://example.test/solution"
  linked.links.code = "https://example.test/code"
  const left = renderPanel("cover", locales.ru, linked, {}, {}, "gate")
  const right = renderPanel("links", locales.ru, linked, {}, {}, "gate")
  assert.ok(left.includes(linked.links.solution))
  assert.equal(left.includes(linked.links.code), false)
  assert.ok(right.includes(linked.links.code))
  assert.equal(right.includes(linked.links.solution), false)
  assert.ok(left.includes("gate-craft-left") && right.includes("gate-craft-right"))
  assert.equal((left.match(/class="gate-craft-front-art"/g) ?? []).length, 1)
  assert.equal((right.match(/class="gate-craft-front-art"/g) ?? []).length, 1)
})

test("print diagrams escape supplied labels and reject unsupported kinds", () => {
  const visual = renderDiagram("architecture", { rules: "<script>alert(1)</script>" })
  assert.equal(visual.includes("<script>"), false)
  assert.ok(visual.includes("&lt;script&gt;"))
  assert.throws(() => renderDiagram("unknown"), /unknown brochure diagram/)
})

test("Z places the demo with the worked example and the source with the technical approach", () => {
  const linked = structuredClone(config)
  linked.links.solution = "https://example.test/demo"
  linked.links.code = "https://example.test/source"
  const codes = { solution: "<svg></svg>", code: "<svg></svg>" }
  const model = geometry("z", "A4")
  assert.equal(imposedPanels(model, "outside")[0].role, "example")
  for (const role of [...model.inside, ...model.backs]) {
    const face = renderPanel(role, locales.ru, linked, {}, codes, "z")
    assert.equal(face.includes(linked.links.solution), role === "example")
    assert.equal(face.includes(linked.links.code), role === "technical")
    if (role === "example" || role === "technical")
      assert.equal(face.includes('class="qr-slot"'), false)
  }
})
