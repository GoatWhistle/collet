import { comparison, renderDiagram } from "./diagrams.mjs"
import { foldedPaper } from "./fold-art.mjs"
import { renderGateBody } from "./gate-panels.mjs"
import { escapeHtml, heading, image, paragraph, titleLines } from "./markup.mjs"
import { exampleVisual, productBrand, proof, qr, technicalNotes } from "./panel-content.mjs"
import { renderZPanel } from "./z-panels.mjs"

function cover(fold, content) {
  const { copy } = content
  const [leftNote, rightNote] = copy.foldNotes[fold]
  const half = fold === "half"
  const access = half
    ? `<div class="cover-links">
    ${qr("solution", content, copy.halfSolutionLink)}
    ${qr("code", content, copy.halfCodeLink)}
  </div>`
    : ""
  return `${productBrand(content)}
    <h1>${titleLines(copy.coverTitle)}</h1>
    ${paragraph(copy.promise, "cover-promise")}
    <figure class="${half ? "half-cover-artwork" : "cover-artwork"}">
      ${foldedPaper(fold, "cover-art", copy.coverTitle.trim()[0])}
      <figcaption class="fold-caption"><span>${escapeHtml(leftNote)}</span><span>${escapeHtml(rightNote)}</span></figcaption>
    </figure>${access}`
}

function technicalSpread({ copy }) {
  return `${heading(copy.technicalTitle, copy.technicalIntro)}
    <div class="technical-composition">
      <figure class="architecture-figure">${renderDiagram("architecture", copy.diagrams.architecture)}</figure>
      ${technicalNotes(copy)}
    </div>
    <div class="stack-line"><strong>${escapeHtml(copy.stackTitle)}</strong><span>${escapeHtml(copy.stack)}</span></div>`
}

function solutionSpread(content) {
  const { copy } = content
  return `${heading(copy.solutionTitle, copy.solutionIntro)}
    ${exampleVisual("half", content)}
    <section class="half-benefit"><h3>${escapeHtml(copy.businessTitle.replace(/\n/g, " "))}</h3>
      ${comparison(copy.diagrams.business)}
    </section>${proof(copy, 2)}`
}

function team(content) {
  const { config, assets } = content
  const name = escapeHtml(config.teamName)
  const signature = assets.teamMark
    ? `${image(assets.teamMark, config.teamName, "team-mark")}<div class="team-wordmark">${name}</div>`
    : `<div class="team-fallback">${name}</div>`
  return `<div class="team-signature">${signature}</div>
    <div class="team-contact">${qr("team", content)}</div>`
}

const sharedPanels = {
  cover: (content) => cover("z", content),
  coverLinks: (content) => cover("half", content),
  technicalSpread,
  solutionSpread,
  team,
}

const foldPanels = { gate: renderGateBody, z: renderZPanel }

export function renderPanel(role, locale, config, assets, qrs, fold = "gate") {
  const content = { copy: locale.content, config, assets, qrs }
  const body = foldPanels[fold]?.(role, content) ?? sharedPanels[role](content)
  return `<article class="panel-content role-${role}" data-role="${role}"><div class="panel-body">${body}</div></article>`
}
