import { renderDiagram } from "./diagrams.mjs"
import { sheetMap } from "./sheet-map.mjs"
import { escapeHtml, image, paragraph } from "./markup.mjs"

export function productBrand({ config, assets }) {
  const mark = assets.productMark
    ? image(assets.productMark, "", "product-mark")
    : `<span class="product-mark" aria-hidden="true">${assets.projectSymbol ?? ""}</span>`
  return `<div class="cover-name">${mark}<span>${escapeHtml(config.productName)}</span></div>`
}

function qrPlaceholder(label) {
  const finders = [
    [4, 4],
    [18, 4],
    [4, 18],
  ]
    .map(
      ([x, y]) =>
        `<g transform="translate(${x} ${y})">
      <path fill-rule="evenodd" d="M0 0h7v7H0zM1 1v5h5V1z"/><path d="M2 2h3v3H2z"/>
    </g>`,
    )
    .join("")
  const pattern = [
    "M12 4h2v3h-1v2h-1zM15 6h1v4h-2V9h1zM12 11h3v2h-3zM5 12h2v2H5z",
    "M8 13h3v2H9v2H7v-2h1zM4 15h2v2H4zM15 14h2v3h-2zM18 12h2v2h-2z",
    "M21 13h4v2h-2v2h-2zM12 16h2v3h-2zM16 19h3v2h-2v2h-2v-3h1zM20 18h2v3h-2z",
    "M23 18h2v1h-2zM12 22h1v3h-1zM18 24v-2h2v1h2v2h-4zM23 21h2v4h-1v-2h-1z",
  ].join("")
  return `<div class="qr-slot"><svg viewBox="0 0 29 29" role="img" aria-label="${escapeHtml(label)}" shape-rendering="crispEdges">
    ${finders}<path class="qr-sample-data" d="${pattern}"/>
  </svg></div>`
}

export function qr(key, { copy, config, qrs }, description = "") {
  const url = config.links[key]
  const label = escapeHtml(copy[`${key}Qr`])
  const code = qrs[key] ?? qrPlaceholder(copy.qrPlaceholder)
  const address = url?.replace(/^https?:\/\//, "").replace(/\/$/, "")
  const caption = address
    ? `<span class="qr-address">${escapeHtml(address)}</span>`
    : description && paragraph(description, "qr-description")
  const link = url ? `<a href="${escapeHtml(url)}" aria-label="${label}">${code}</a>` : code
  return `<div class="qr-item">${link}<div class="qr-copy"><strong>${label}</strong>${caption}</div></div>`
}

export function technicalNotes(copy) {
  const notes = copy.technicalNotes
    .map(
      ({ title, text }) => `<div><dt>${escapeHtml(title)}</dt><dd>${escapeHtml(text)}</dd></div>`,
    )
    .join("")
  return `<dl class="technical-notes">${notes}</dl>`
}

export function exampleVisual(fold, { copy, assets }) {
  if (!assets.productImage) {
    return sheetMap(fold, copy.sheet, fold === "z", assets.teamMark, copy.coverTitle.trim()[0])
  }
  const caption = copy.imageCaption
    ? `<figcaption>${escapeHtml(copy.imageCaption)}</figcaption>`
    : ""
  return `<figure class="real-screen">${image(assets.productImage, copy.imageLabel, "product-image")}${caption}</figure>`
}

export function proof(copy, limit) {
  const evidence = copy.diagrams.evidence
  const table = renderDiagram("evidence", { ...evidence, rows: evidence.rows.slice(0, limit) })
  return `<section class="evidence-composition"><h3>${escapeHtml(copy.evidenceTitle)}</h3>${table}</section>`
}
