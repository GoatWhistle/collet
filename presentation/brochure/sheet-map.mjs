import { escapeHtml } from "./markup.mjs"
import { geometry, imposedPanels } from "./geometry.mjs"
import { miniatureCover } from "./fold-art.mjs"

function miniFace(fold, role, width, height, teamMark, glyph) {
  const rect = (x, y, w, h, ink = "--text-primary") =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="var(${ink})"/>`
  const heading = rect(4, 6, width * 0.66, 2.2) + rect(4, 11, width * 0.44, 1.4)
  const foot = rect(4, height - 10, width * 0.7, 1) + rect(4, height - 7, width * 0.4, 1)
  if (role === "team")
    return `${teamMark ? `<image href="${escapeHtml(teamMark)}" x="4" y="20" width="${width - 8}" height="${height - 48}"/>` : ""}${rect(width * 0.25, height - 22, width * 0.5, 2.4)}`
  if (["cover", "coverLinks", "links"].includes(role)) {
    return heading + miniatureCover(fold, role, width, height, glyph) + foot
  }
  const diagram = (view) =>
    `<svg x="4" y="24" width="${width - 8}" height="${height - 48}" viewBox="0 0 48 44">${view}</svg>`
  if (role.startsWith("technical"))
    return (
      heading +
      diagram(
        '<path d="M11 7v7h26V7M24 14v22m-13 4v-7h26v7" fill="none" stroke="var(--action-primary)"/>' +
          rect(0, 0, 20, 8, "--print-shade") +
          rect(28, 0, 20, 8, "--print-shade") +
          rect(6, 18, 36, 10, "--action-primary") +
          rect(1, 37, 19, 5, "--print-shade") +
          rect(28, 37, 19, 5, "--print-shade"),
      ) +
      foot
    )
  if (role.startsWith("solution"))
    return (
      heading +
      diagram(
        [0, 25]
          .map(
            (x) =>
              rect(x, 12, 22, 17, "--print-tint") +
              rect(x + 7, 12, 0.7, 17, "--action-primary") +
              rect(x + 14, 12, 0.7, 17, "--action-primary"),
          )
          .join(""),
      ) +
      foot
    )
  if (role === "example")
    return (
      heading +
      rect(4, 29, width - 8, 36, "--print-tint") +
      rect(7, 39, width * 0.43, 1.5) +
      rect(7, 45, width * 0.65, 3, "--ink-shade") +
      rect(7, 50, width * 0.5, 3, "--ink-shade") +
      foot
    )
  return (
    heading +
    rect(4, 30, width * 0.68, 1.6) +
    rect(4, 34, width * 0.48, 1.4) +
    rect(4, 44, width - 8, 25, "--print-tint") +
    rect(7, 51, width * 0.56, 1.5) +
    rect(7, 55, width * 0.38, 1) +
    foot
  )
}

export function sheetMap(fold, copy, stacked, teamMark, glyph) {
  const model = geometry(fold, "A4")
  const sheets = ["outside", "inside"]
    .map((side) => {
      const panels = imposedPanels(model, side)
      const width = 150,
        height = (width * model.height) / model.width
      const art = panels
        .map(({ width: panel, x, role }, i) => {
          const w = (panel * width) / model.width
          return `<g transform="translate(${(x * width) / model.width} 0)">${miniFace(fold, role, w, height, teamMark, glyph)}${i ? `<path class="sheet-crease" d="M0 0V${height}"/>` : ""}</g>`
        })
        .join("")
      const names = panels.map(({ role }) => escapeHtml(copy.roles[role]))
      return `<div class="map-side"><svg viewBox="-1 -1 152 ${height + 2}" aria-hidden="true"><rect class="map-stock" width="150" height="${height}"/>${art}</svg><h3>${escapeHtml(copy[side])}</h3><p>${names.join(" / ")}</p></div>`
    })
    .join("")
  return `<div class="sheet-map${stacked ? " stacked" : ""}">${sheets}</div>`
}
