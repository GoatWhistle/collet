import fs from "node:fs"
import path from "node:path"
import { parseArgs } from "node:util"
import JSZip from "jszip"
import PptxGenJS from "pptxgenjs"
import { ROOT } from "./assemble.mjs"
import { deckUrl, launch, requireDeck, waitReady } from "./browser.mjs"

const { values } = parseArgs({
  options: {
    deck: { type: "string" },
    out: { type: "string", default: path.join("dist", "deck.pptx") },
    scale: { type: "string", default: "2" },
    quality: { type: "string", default: "92" },
    budget: { type: "string", default: "60" },
  },
})

const WIDTH = 1920
const HEIGHT = 1080
const MB = 1024 * 1024
const MASTER = "DECK"
const scale = Number(values.scale)
const quality = Number(values.quality)
const budget = Number(values.budget) * MB
const deckFile = values.deck ? path.resolve(ROOT, values.deck) : undefined
const out = path.resolve(ROOT, values.out)

if (!(scale > 0 && scale <= 4) || !(quality > 0 && quality <= 100) || !(budget > 0)) {
  console.error("--scale must be in (0, 4], --quality in (0, 100], --budget in MB above 0")
  process.exit(1)
}

requireDeck(deckFile)
const browser = await launch()
const fail = async (message) => {
  await browser.close()
  console.error(message)
  process.exit(1)
}

const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT }, deviceScaleFactor: scale })
const errors = []
page.on("pageerror", (error) => errors.push(error.message))
page.on("console", (message) => {
  if (message.type() === "error") errors.push(message.text())
})
await page.emulateMedia({ media: "print" })
await page.goto(deckUrl("?print", "", deckFile))
await waitReady(page).catch(() => fail("deck did not become ready in print mode"))
await page.evaluate(() => document.fonts.ready)
await page.waitForTimeout(300)

const deck = await page.evaluate(() => {
  const plain = (html) => {
    const box = document.createElement("div")
    box.innerHTML = String(html)
    return box.textContent.replace(/\s+/g, " ").trim()
  }
  const notes = window.deckKit?.notes ?? {}
  const listed = window.deck?.slides ?? []
  return {
    title: document.title,
    lang: document.documentElement.lang || "en",
    fonts: document.fonts.status,
    slides: [...document.querySelectorAll(".slide")].map((el, index) => {
      const note = notes[el.id] ?? {}
      return {
        name: `${String(index + 1).padStart(2, "0")}-${el.id}`,
        title: el.dataset.title || listed[index]?.title || el.id,
        say: (note.say ?? []).map(plain).filter(Boolean),
        caveat: (note.caveat ?? []).map(plain).filter(Boolean),
      }
    }),
  }
})

if (deck.fonts !== "loaded") await fail(`fonts are not loaded (document.fonts.status is ${deck.fonts})`)
if (!deck.slides.length) await fail("no .slide elements in the deck")

const settle = (index) =>
  page.evaluate(async (i) => {
    const slide = document.querySelectorAll(".slide")[i]
    slide.scrollIntoView()
    const images = [...slide.querySelectorAll("img")]
    await Promise.all(
      images.map((img) => {
        img.loading = "eager"
        return img.decode().catch(() => null)
      }),
    )
    const box = slide.getBoundingClientRect()
    if (Math.round(box.width) !== 1920 || Math.round(box.height) !== 1080) {
      return `slide box is ${Math.round(box.width)}x${Math.round(box.height)}, expected 1920x1080`
    }
    const broken = images.find((img) => !img.complete || !img.naturalWidth)
    if (broken) return `image did not load: ${broken.alt || broken.className || "img"}`
    const blank = [...slide.querySelectorAll("[data-qr-matrix]")].find((node) => !node.querySelector("canvas"))
    if (blank) return `QR code was not drawn: ${blank.dataset.label || blank.dataset.qr || "qr"}`
    return ""
  }, index)

const perSlide = budget / deck.slides.length
const shots = []
for (const [index, slide] of deck.slides.entries()) {
  try {
    const problem = await settle(index)
    if (problem) throw new Error(problem)
    const target = page.locator(".slide").nth(index)
    const png = await target.screenshot({ type: "png", animations: "disabled" })
    let shot = { type: "png", data: png }
    if (png.length > perSlide) {
      const jpeg = await target.screenshot({ type: "jpeg", quality, animations: "disabled" })
      if (jpeg.length < png.length) shot = { type: "jpeg", data: jpeg }
    }
    shots.push({ ...slide, ...shot })
  } catch (error) {
    await fail(`capture failed on slide ${slide.name}: ${String(error.message).split("\n")[0]}`)
  }
}
await browser.close()

if (errors.length) {
  console.error(`page errors:\n${[...new Set(errors)].join("\n")}`)
  process.exit(1)
}

const locale = new Intl.Locale(deck.lang).maximize()
const lang = `${locale.language}-${locale.region}`
const notesText = (shot) => [shot.say.join("\n"), shot.caveat.join("\n")].filter(Boolean).join("\n\n")

const pptx = new PptxGenJS()
pptx.layout = "LAYOUT_WIDE"
pptx.title = deck.title
pptx.defineSlideMaster({
  title: MASTER,
  objects: [{ placeholder: { options: { name: "title", type: "title", x: 0, y: 0, w: "100%", h: 1 }, text: "" } }],
})
for (const shot of shots) {
  const slide = pptx.addSlide({ masterName: MASTER })
  slide.addText(shot.title, { placeholder: "title", lang })
  slide.addImage({
    data: `image/${shot.type};base64,${shot.data.toString("base64")}`,
    x: 0,
    y: 0,
    w: "100%",
    h: "100%",
    altText: shot.title,
    objectName: shot.name,
  })
  const text = notesText(shot)
  if (text) slide.addNotes(text)
}

const TITLE_SHAPE = /<p:sp><p:nvSpPr><p:cNvPr ([^>]*?)(\/?)>((?:(?!<\/p:nvSpPr>)[\s\S])*?<p:ph\b[^>]*\btype="title")/
const NOTES_BODY = /<a:p><a:r><a:rPr lang="en-US" dirty="0"\/><a:t>([\s\S]*?)<\/a:t><\/a:r><a:endParaRPr lang="en-US" dirty="0"\/><\/a:p>/
const paragraph = (line) =>
  line ? `<a:p><a:r><a:rPr lang="${lang}" dirty="0"/><a:t>${line}</a:t></a:r></a:p>` : `<a:p><a:endParaRPr lang="${lang}" dirty="0"/></a:p>`
const rewrite = async (zip, pattern, change) => {
  for (const file of zip.file(pattern)) {
    const xml = await file.async("string")
    const next = change(xml)
    if (next === null) {
      console.error(`${file.name}: unexpected pptxgenjs output, cannot post-process it`)
      process.exit(1)
    }
    zip.file(file.name, next)
  }
}

const zip = await JSZip.loadAsync(await pptx.write({ outputType: "nodebuffer", compression: true }))
await rewrite(zip, /^ppt\/slides\/slide\d+\.xml$/, (xml) =>
  TITLE_SHAPE.test(xml) ? xml.replace(TITLE_SHAPE, '<p:sp><p:nvSpPr><p:cNvPr $1 hidden="1"$2>$3') : null,
)
await rewrite(zip, /^ppt\/notesSlides\/notesSlide\d+\.xml$/, (xml) =>
  NOTES_BODY.test(xml) ? xml.replace(NOTES_BODY, (_, text) => text.split(/\r?\n/).map(paragraph).join("")) : null,
)

fs.mkdirSync(path.dirname(out), { recursive: true })
fs.writeFileSync(out, await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }))
const size = fs.statSync(out).size
const jpegs = shots.filter((shot) => shot.type === "jpeg").length
const pixels = `${Math.round(WIDTH * scale)}x${Math.round(HEIGHT * scale)}`
const kinds = `${shots.length - jpegs} png, ${jpegs} jpeg q${quality}`
console.log(`${path.relative(ROOT, out)} ${shots.length} slides, ${pixels}, ${kinds}, ${(size / MB).toFixed(1)} MB`)
if (size > budget) console.warn(`warn: above the ${values.budget} MB budget, try --scale 1.5 or a lower --quality`)
