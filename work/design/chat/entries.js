import { chart, copyResult, resultsTable } from "./results.js";
import { fileName } from "./measurements.js";
import { appear } from "./motion.js";

export const byId = id => document.getElementById(id);

export function icon(name) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  for (const [key, value] of Object.entries({ class: "ico", "aria-hidden": "true", fill: "none", stroke: "currentColor", "stroke-width": "1.7", "stroke-linecap": "round", "stroke-linejoin": "round" })) svg.setAttribute(key, value);
  const glyph = document.createElementNS(svg.namespaceURI, "use");
  glyph.setAttribute("href", "icons.svg#" + name);
  svg.append(glyph);
  return svg;
}

export function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

export function button(text, className, click) {
  const node = element("button", className, text);
  node.type = "button";
  node.addEventListener("click", click);
  return node;
}

export function announce(text) {
  byId("notice").textContent = text;
}

export function bindMessageDetails() {
  document.addEventListener("pointerup", event => {
    if (!event.isPrimary) return;
    const open = document.querySelector(".entry[data-details]");
    if (open?.querySelector(".metadata").contains(event.target)) return;
    open?.removeAttribute("data-details");
    if (event.pointerType === "mouse" || event.target.closest("button, a") || !window.getSelection()?.isCollapsed) return;
    const entry = event.target.closest(".bubble")?.closest(".entry:not(.error)");
    if (entry && entry !== open) entry.setAttribute("data-details", "");
  });
}

function metadata(entry) {
  const row = element("div", "metadata");
  const copy = button("", "copy", async () => {
    try {
      const text = [entry.text, ...(entry.blocks ?? []).map(blockText), copyResult(entry.attachment)].filter(Boolean).join("\n");
      await navigator.clipboard.writeText(text);
      copy.replaceChildren(icon("check"));
      appear(copy.firstChild, "scale(.9)", "--dur-fast");
      announce("Сообщение скопировано");
      setTimeout(() => copy.replaceChildren(icon("copy")), 1600);
    } catch {
      announce("Браузер запретил копирование. Можно выделить текст сообщения.");
    }
  });
  copy.title = "Скопировать сообщение";
  copy.setAttribute("aria-label", copy.title);
  copy.append(icon("copy"));
  row.append(element("time", "", entry.time), copy);
  return row;
}

function blockText(block) {
  if (block.items) return block.items.map((item, index) => (block.kind === "steps" ? (index + 1) + ". " : "• ") + item).join("\n");
  return block.text;
}

function renderBlock(block) {
  if (block.items) {
    const list = element(block.kind === "steps" ? "ol" : "ul", "reply-list");
    for (const item of block.items) list.append(element("li", "", item));
    return list;
  }
  if (block.kind === "quote") return element("blockquote", "reply-quote", block.text);
  const pre = element("pre", "reply-code");
  pre.tabIndex = 0;
  pre.setAttribute("role", "region");
  pre.setAttribute("aria-label", "Пример кода");
  pre.append(element("code", "", block.text));
  return pre;
}

export function renderEntry(entry, openSource, retry) {
  const node = element("article", "entry " + entry.role);
  if (entry.role === "error") {
    const failure = element("div", "bubble failure");
    failure.append(element("strong", "", "Не удалось получить ответ"), element("p", "", "Ваше сообщение сохранено."), button("Повторить запрос", "", retry));
    node.append(failure);
    return node;
  }
  node.setAttribute("aria-label", entry.role === "assistant" ? "Ответ ассистента" : "Ваше сообщение");
  const bubble = element("div", entry.attachment ? "bubble rich" : "bubble");
  const shortQuestion = entry.role === "user" && entry.text.length <= 100 && !entry.text.includes("\n");
  const text = element("p", shortQuestion ? "short-question" : "", entry.text);
  bubble.append(text);
  for (const block of entry.blocks ?? []) bubble.append(renderBlock(block));
  if (entry.attachment) {
    const attachment = element("div", "attachment");
    attachment.append(entry.attachment === "chart" ? chart() : resultsTable());
    const source = button(fileName, "source-link", openSource);
    source.prepend(icon("file"));
    source.title = "Открыть исходные измерения";
    source.append(icon("out"));
    attachment.append(source);
    bubble.append(attachment);
  }
  node.append(bubble, metadata(entry));
  return node;
}
