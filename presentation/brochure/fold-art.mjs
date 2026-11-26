import { escapeHtml } from "./markup.mjs"
import { FOLDS } from "./geometry.mjs"

const foldDrawings = {
  gate: {
    view: "0 0 480 290",
    x: [20, 123, 357, 460],
    y: [36, 77, 35, 68],
    height: 174,
    widths: [75, 150, 75],
  },
  z: {
    view: "0 0 330 300",
    x: [13, 115, 215, 317],
    y: [68, 26, 80, 38],
    height: 188,
    widths: [100, 100, 100],
  },
  half: {
    view: "0 0 450 264",
    x: [17, 225, 433],
    y: [30, 74, 30],
    height: 158,
    widths: [150, 150],
  },
}

function printedMotif(fold, letter) {
  if (fold === "half") {
    return `<text x="150" y="173" text-anchor="middle" class="specimen-letter">${escapeHtml(letter)}</text>`
  }
  if (fold === "z") {
    return [0, 23, 46, 69]
      .map(
        (y) =>
          `<path class="sound-wave" d="M-15 ${88 + y}C44 ${88 + y} 50 ${9 + y} 97 ${9 + y}S155 ${108 + y} 203 ${108 + y}S261 ${19 + y} 315 ${19 + y}"/>`,
      )
      .join("")
  }
  return [109, 92, 75, 58, 41, 24]
    .map((r, i) => `<circle cx="150" cy="119" r="${r}" class="${i % 2 ? "stock" : "pigment"}"/>`)
    .join("")
}

function foldedFaces(fold, letter) {
  const { x, y, height, widths } = foldDrawings[fold]
  const motif = printedMotif(fold, letter)
  let offset = 0
  return widths
    .map((width, i) => {
      const dx = (x[i + 1] - x[i]) / width
      const dy = (y[i + 1] - y[i]) / width
      const start = offset
      offset += width
      return `<g class="paper-face face-${i}" transform="matrix(${dx} ${dy} 0 ${height / 180} ${x[i]} ${y[i]})">
      <rect class="stock" width="${width}" height="180"/>
      <svg width="${width}" height="180" viewBox="${start} 0 ${width} 180" overflow="hidden">${motif}</svg>
      <path class="paper-edge" d="M0 0H${width}V180H0Z"/>
    </g>`
    })
    .join("")
}

export function foldedPaper(fold, className, letter = "") {
  return `<svg class="${className}" viewBox="${foldDrawings[fold].view}" aria-hidden="true">${foldedFaces(fold, letter)}</svg>`
}

export function miniatureCover(fold, role, width, height, glyph) {
  const split = fold === "gate"
  const view = split ? `${role === "links" ? 240 : 0} 0 240 290` : foldDrawings[fold].view
  return `<svg y="20" width="${width}" height="${height - 36}" viewBox="${view}" overflow="hidden">${foldedFaces(fold, glyph)}</svg>`
}

export function editionStrip(copy) {
  if (!copy.accentCaption) return ""
  const forms = FOLDS.map(
    (fold) =>
      `<div>${foldedPaper(fold, "edition-form", copy.coverTitle.trim()[0])}<span>${escapeHtml(copy.formNames[fold])}</span></div>`,
  )
  return `<figure class="edition-strip">
    <div class="edition-forms">${forms.join("")}</div>
    <figcaption><i aria-hidden="true"></i>${escapeHtml(copy.accentCaption)}</figcaption>
  </figure>`
}
