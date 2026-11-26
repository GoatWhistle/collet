import { comparison, renderDiagram } from "./diagrams.mjs"
import { editionStrip } from "./fold-art.mjs"
import { escapeHtml, heading, paragraph } from "./markup.mjs"
import { exampleVisual, proof, qr, technicalNotes } from "./panel-content.mjs"

function zExample(content) {
  const { zFold } = content.copy
  return `${heading(zFold.caseTitle, zFold.caseIntro)}
    <figure class="revision-proof">
      <figcaption>${escapeHtml(zFold.editLabel)}</figcaption>
      <del>${escapeHtml(zFold.original)}</del><ins>${escapeHtml(zFold.revised)}</ins>
      ${paragraph(zFold.reason)}
    </figure>
    <section class="case-result"><h3>${escapeHtml(zFold.resultTitle)}</h3>${paragraph(zFold.result)}</section>
    <div class="z-access">${qr("solution", content, zFold.solutionGuide)}</div>`
}

function zBusiness({ copy }) {
  const { zFold } = copy
  return `${heading(copy.businessTitle, zFold.businessIntro)}
    ${editionStrip(copy)}${comparison(copy.diagrams.business)}
    <section class="measure"><h3>${escapeHtml(zFold.verificationTitle)}</h3>
      ${paragraph(copy.diagrams.business.criterion)}
    </section>`
}

function zTechnical(content) {
  const { copy } = content
  return `${heading(copy.technicalTitle, copy.zFold.technicalIntro)}
    ${renderDiagram("architecture", copy.diagrams.architecture)}${technicalNotes(copy)}
    <div class="z-access">${qr("code", content, copy.zFold.codeGuide)}</div>`
}

const zPanels = {
  example: zExample,
  business: zBusiness,
  technical: zTechnical,
  solution: (content) => `${heading(content.copy.solutionTitle, content.copy.zFold.solutionIntro)}
    ${exampleVisual("z", content)}${proof(content.copy, 2)}`,
}

export function renderZPanel(role, content) {
  return zPanels[role]?.(content) ?? null
}
