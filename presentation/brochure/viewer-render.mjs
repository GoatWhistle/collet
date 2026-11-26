import { FOLDS, geometry, imposedPanels, printSize } from "./geometry.mjs"
import { icon } from "./icons.mjs"
import { escapeHtml } from "./markup.mjs"
import { renderPanel } from "./panels.mjs"

function foldIcon(fold) {
  return `<span class="fold-diagram ${fold}" aria-hidden="true"><i></i>${fold === "half" ? "" : "<i></i>"}<i></i></span>`
}

function action(id, label, name, className = "") {
  return `<button type="button" data-action="${id}" class="${className}">${icon(name)}${escapeHtml(label)}</button>`
}

function sheetStyle(model) {
  return `--sheet-width:${model.width}mm;--sheet-height:${model.height}mm;--paper-scale:${model.height / 210}`
}

export function renderFlat(model, side, data, locale) {
  const panels = imposedPanels(model, side).map((panel) => {
    const body = renderPanel(panel.role, locale, data.config, data.assets, data.qrs, model.fold)
    return `<div class="flat-panel" data-physical="${panel.index}" style="left:${panel.x}mm;width:${panel.width}mm">
      ${body}<div class="safe-guide"></div>
    </div>`
  })
  const guides = model.folds.map((position) => {
    const left = side === "outside" ? model.width - position : position
    return `<div class="fold-guide" style="left:${left}mm"></div>`
  })
  return `<div class="flat-sheet">${panels.join("")}${guides.join("")}</div>`
}

function trimMarks(model, size) {
  if (!size.bleed) return ""
  return [0, 1]
    .flatMap((x) =>
      [0, 1].map((y) => {
        const left = size.bleed + x * model.width
        const top = size.bleed + y * model.height
        return `<i class="trim-mark horizontal" style="left:${x ? size.width - 2 : 0}mm;top:${top}mm"></i>
      <i class="trim-mark vertical" style="left:${left}mm;top:${y ? size.height - 2 : 0}mm"></i>`
      }),
    )
    .join("")
}

export function renderPrint(model, state, data, locale) {
  const size = printSize(state.paper, state.profile)
  const style = `--page-width:${size.width}mm;--page-height:${size.height}mm;--bleed:${size.bleed}mm;${sheetStyle(model)}`
  const marks = trimMarks(model, size)
  return ["outside", "inside"]
    .map((side) => {
      const label = side === "outside" ? locale.ui.frontLabel : locale.ui.backLabel
      return `<section class="print-page paper ${state.proof ? "proof" : ""}" data-theme="light" data-fold="${model.fold}" style="${style}">
      <span class="proof-label">${escapeHtml(label)}</span>
      <div class="print-trim">${renderFlat(model, side, data, locale)}</div>${marks}
    </section>`
    })
    .join("")
}

export function renderStage(model, state, data, locale) {
  if (state.view !== "threeD") {
    return `<div class="flat-holder paper" data-theme="light" data-fold="${model.fold}">${renderFlat(model, state.view, data, locale)}</div>`
  }
  const face = (role) => renderPanel(role, locale, data.config, data.assets, data.qrs, model.fold)
  const leaves = model.panels.map(({ index, x, width }) => {
    const origin = index === 0 ? "right" : "left"
    return `<div class="leaf" data-leaf="${index}" style="left:${x}mm;width:${width}mm;transform-origin:${origin} center">
      <div class="face front">${face(model.inside[index])}</div>
      <div class="face back">${face(model.backs[index])}</div>
    </div>`
  })
  return `<div class="world paper" data-theme="light" data-fold="${model.fold}"><div class="book">${leaves.join("")}</div></div>`
}

const millimetres = new Intl.NumberFormat("ru", { maximumFractionDigits: 2 })

function dimensions(model, ui) {
  const foldedWidth = model.fold === "half" ? model.width / 2 : model.panels[1].width
  const size = (width) =>
    `${millimetres.format(width)} × ${millimetres.format(model.height)} ${escapeHtml(ui.mm)}`
  return `<div class="dimensions">
    <span class="dimension-value">${size(model.width)}</span>
    <span class="folded-size">${escapeHtml(ui.closedSize)}: ${size(foldedWidth)}</span>
  </div>`
}

function viewTabs(state, ui) {
  const formats = FOLDS.map(
    (fold) =>
      `<button data-fold="${fold}" aria-pressed="${state.fold === fold}">${foldIcon(fold)}${escapeHtml(ui[fold])}</button>`,
  )
  const views = ["threeD", "outside", "inside"].map(
    (view) =>
      `<button data-view="${view}" aria-pressed="${state.view === view}">${escapeHtml(ui[view])}</button>`,
  )
  return `<div class="format-bar">
    <div class="format-tabs" role="group" aria-label="${escapeHtml(ui.format)}">${formats.join("")}</div>
    <div class="view-tabs" role="group" aria-label="${escapeHtml(ui.title)}">${views.join("")}</div>
  </div>`
}

export function renderViewer(
  state,
  data,
  model = geometry(state.fold, state.paper, data.config.gateInsetMm),
) {
  const locale = data.locales.ru
  const ui = locale.ui
  return `<div class="viewer">
    <header class="app-header"><h1>${escapeHtml(ui.title)}</h1>
      <div class="header-actions">${action("print", ui.print, "print", "primary")}</div>
    </header>
    <main class="workspace"><section class="workspace-main">
      ${viewTabs(state, ui)}
      <div id="stage" class="stage ${state.proof ? "with-guides" : ""}" data-view="${state.view}"
           tabindex="0" aria-label="${escapeHtml(ui.drag)}" style="${sheetStyle(model)}">
        ${renderStage(model, state, data, locale)}${dimensions(model, ui)}
      </div>
      <div class="viewer-bottom"><div class="action-row">
        ${action("toggle", state.left < 50 ? ui.open : ui.close, "unfold")}${action("turn", ui.turn, "turn")}
      </div></div>
    </section></main>
  </div><div class="print-pages">${renderPrint(model, state, data, locale)}</div>`
}
