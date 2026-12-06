import { comparison, renderDiagram } from "./diagrams.mjs"
import { editionStrip, foldedPaper } from "./fold-art.mjs"
import { escapeHtml, heading, paragraph } from "./markup.mjs"
import { exampleVisual, productBrand, proof, qr, technicalNotes } from "./panel-content.mjs"

function gateDoor(left, content) {
  const { copy } = content
  const brand = left ? productBrand(content) : '<div class="brand-spacer" aria-hidden="true"></div>'
  const access = left
    ? qr("solution", content, copy.halfSolutionLink)
    : qr("code", content, copy.halfCodeLink)
  return `<div class="gate-craft-door">
    <header class="gate-craft-door-head">
      ${brand}<h1>${escapeHtml(left ? copy.gateTitleLeft : copy.gateTitleRight)}</h1>
      ${paragraph(left ? copy.gateTextLeft : copy.gateTextRight)}
    </header>
    <div class="gate-craft-art-window gate-craft-${left ? "left" : "right"}">
      <div class="gate-craft-art-strip">${foldedPaper("gate", "gate-craft-front-art")}</div>
    </div>
    <div class="gate-craft-access">${access}</div>
  </div>`
}

const gateInside = {
  technical: ({ copy }) => `${heading(copy.technicalTitle, copy.gateCraft.technicalIntro)}
    ${renderDiagram("architecture", copy.diagrams.architecture)}${technicalNotes(copy)}`,
  solution: (
    content,
  ) => `${heading(content.copy.gateCraft.solutionTitle, content.copy.gateCraft.solutionIntro)}
    ${exampleVisual("gate", content)}${proof(content.copy, 3)}`,
  business: ({ copy }) => `${heading(copy.businessTitle, copy.gateCraft.businessIntro)}
    ${editionStrip(copy)}${comparison(copy.diagrams.business)}
    <section class="measure"><h3>${escapeHtml(copy.gateCraft.measureTitle)}</h3>
      ${paragraph(copy.gateCraft.measureText)}
    </section>`,
}

export function renderGateBody(role, content) {
  if (role === "cover" || role === "links") return gateDoor(role === "cover", content)
  if (!Object.hasOwn(gateInside, role)) return null
  return `<div class="gate-inside ${role}">${gateInside[role](content)}</div>`
}
