import { escapeHtml } from "./markup.mjs"

const flowSpecimens = {
  text: '<path d="M4 7h20M14 7v16M8 23h12M30 12h17M30 17h14M30 22h11"/>',
  style:
    '<g stroke="none"><circle cx="14" cy="15" r="9" fill="var(--text-primary)"/><circle cx="26" cy="15" r="9" fill="var(--action-primary)"/><circle cx="38" cy="15" r="9" fill="var(--paper-signal-line)"/></g>',
  preview:
    '<rect x="7" y="3" width="36" height="24" rx="2"/><path d="M7 9h36m-29 0V6m4 3V6m-2 15 9-3 9 3V13l-9-2-9 3Z"/>',
  print: '<path d="M11 4h24v20H11zM35 8h5v20H16v-4M16 10h14m-14 4h11"/>',
}

function buildFlow(labels) {
  const item = (label, kind, mark) =>
    `<div class="flow-item ${kind}">${mark ? `<svg viewBox="0 0 52 30" aria-hidden="true">${flowSpecimens[mark]}</svg>` : ""}${escapeHtml(label)}</div>`
  const merge = (path) =>
    `<svg class="flow-merge" viewBox="0 0 120 20" preserveAspectRatio="none" aria-hidden="true"><path d="${path}"/></svg>`
  return `<div class="build-flow">
    <div class="flow-pair">${item(labels.input, "source", "text")}${item(labels.api, "source", "style")}</div>
    ${merge("M30 0v8q0 2 3 2h54q3 0 3-2V0M60 10v10")}
    ${item(labels.rules, "builder")}
    ${merge("M60 0v10M30 20v-8q0-2 3-2h54q3 0 3 2v8")}
    <div class="flow-pair">${item(labels.storage, "output", "preview")}${item(labels.result, "output", "print")}</div>
  </div>`
}

export function comparison(labels) {
  const section = (title, steps, key) =>
    `<section class="comparison-row ${key}"><h3>${escapeHtml(title)}</h3><ol>${steps.map((step) => `<li>${escapeHtml(step)}</li>`).join("")}</ol></section>`
  return `<div class="comparison">${section(labels.before, labels.beforeSteps, "manual")}${section(labels.after, labels.afterSteps, "shared")}</div>`
}

function proofTable(labels) {
  const headers = [labels.scenario, labels.expected].map((label) => `<th>${escapeHtml(label)}</th>`)
  const rows = labels.rows.map(
    (row) => `<tr><td>${escapeHtml(row.case)}</td><td>${escapeHtml(row.expect)}</td></tr>`,
  )
  return `<table class="proof-table"><thead><tr>${headers.join("")}</tr></thead><tbody>${rows.join("")}</tbody></table>`
}

export function renderDiagram(kind, labels = {}) {
  if (kind === "architecture") return buildFlow(labels)
  if (kind === "business") return comparison(labels)
  if (kind === "evidence") return proofTable(labels)
  throw new Error(`unknown brochure diagram: ${kind}`)
}
