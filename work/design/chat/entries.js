import { chart, copyResult, resultsTable } from "./results.js";
import { fileName } from "./measurements.js";
import { appear } from "./motion.js";
import { announce, button, element, icon } from "./dom.js";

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
  if (block.items) return block.items.map((item, index) => (block.kind === "steps" ? (index + 1) + ". " : "- ") + item).join("\n");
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
    const title = element("strong", "", "Не удалось получить ответ");
    title.prepend(icon("alert"));
    const again = button("Повторить", "retry", retry);
    again.prepend(icon("retry"));
    failure.append(title, again);
    node.setAttribute("aria-label", "Ответ не получен");
    node.append(failure);
    return node;
  }
  node.setAttribute("aria-label", entry.role === "assistant" ? "Ответ ассистента" : "Ваше сообщение");
  const bubble = element("div", entry.attachment ? "bubble rich" : "bubble");
  bubble.append(element("p", "", entry.text));
  for (const block of entry.blocks ?? []) bubble.append(renderBlock(block));
  if (entry.attachment) {
    const attachment = element("div", "attachment");
    attachment.append(entry.attachment === "chart" ? chart() : resultsTable());
    const source = button("", "source-link", openSource);
    source.append(icon("file"), element("span", "", fileName), icon("out"));
    source.setAttribute("aria-label", "Открыть " + fileName);
    attachment.append(source);
    bubble.append(attachment);
  }
  node.append(bubble, metadata(entry));
  return node;
}
