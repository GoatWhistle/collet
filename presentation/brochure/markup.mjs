const htmlEntities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }

export function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => htmlEntities[character])
}

export const titleLines = (title) => escapeHtml(title).replace(/\n/g, "<br>")

export const paragraph = (text, className = "") => `<p class="${className}">${escapeHtml(text)}</p>`

export function heading(title, text = "") {
  return `<header class="panel-heading"><h2>${titleLines(title)}</h2>${text ? paragraph(text) : ""}</header>`
}

export function image(source, label, className) {
  return source
    ? `<img class="${className}" src="${escapeHtml(source)}" alt="${escapeHtml(label)}">`
    : ""
}
