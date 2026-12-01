import { bars, chart, copyResult, resultsTable } from "./results.js";
import { fileName } from "./measurements.js";
import { appear } from "./motion.js";
import { announce, button, element, icon } from "./dom.js";
import { blockText, prose, renderBlock } from "./blocks.js";
import { isSpeaking, speak, speechSupported, stopSpeech } from "./speech.js";

const speechProblems = { novoice: "В системе нет русского голоса", unavailable: "Нечего озвучить", failed: "Не удалось озвучить ответ" };
const attachments = { chart, bars, table: resultsTable };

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

export function entryText(entry) {
  return [entry.text, ...(entry.blocks ?? []).map(blockText), copyResult(entry.attachment)].filter(Boolean).join("\n");
}

function copyControl(entry) {
  const copy = button("", "meta-action copy", async () => {
    try {
      await navigator.clipboard.writeText(entryText(entry));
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
  return copy;
}

function speakControl(node, bubble, note) {
  const control = button("", "meta-action speak", () => {
    note.textContent = "";
    if (isSpeaking(control)) return stopSpeech();
    const problem = speak(control, bubble, failure => {
      show(false);
      if (failure) note.textContent = speechProblems[failure];
    });
    if (problem) note.textContent = speechProblems[problem];
    else show(true);
  });
  function show(speaking) {
    control.replaceChildren(icon(speaking ? "stop" : "speaker"));
    control.title = speaking ? "Остановить озвучку" : "Озвучить ответ";
    control.setAttribute("aria-label", control.title);
    control.setAttribute("aria-pressed", String(speaking));
    node.toggleAttribute("data-speaking", speaking);
    if (speaking) announce("Озвучиваю ответ");
  }
  show(false);
  return control;
}

function metadata(entry, node, bubble) {
  const row = element("div", "metadata");
  row.append(element("time", "", entry.time), copyControl(entry));
  if (entry.role === "assistant" && speechSupported) {
    const note = element("span", "speech-note");
    note.setAttribute("role", "status");
    row.append(speakControl(node, bubble, note), note);
  }
  return row;
}

function failure(node, retry) {
  const bubble = element("div", "bubble failure");
  const title = element("strong", "", "Не удалось получить ответ");
  title.prepend(icon("alert"));
  const again = button("Повторить", "retry", retry);
  again.prepend(icon("retry"));
  bubble.append(title, again);
  node.setAttribute("aria-label", "Ответ не получен");
  node.append(bubble);
  return node;
}

export function renderEntry(entry, openSource, retry) {
  const node = element("article", "entry " + entry.role);
  if (entry.role === "error") return failure(node, retry);
  node.setAttribute("aria-label", entry.role === "assistant" ? "Ответ ассистента" : "Ваше сообщение");
  const rich = entry.attachment || entry.blocks?.some(block => ["stats", "scale", "doubts", "sources"].includes(block.kind));
  const bubble = element("div", rich ? "bubble rich" : "bubble");
  const sources = entry.blocks?.find(block => block.kind === "sources")?.items;
  bubble.append(entry.role === "assistant" ? prose(entry.text, sources, openSource) : element("p", "", entry.text));
  for (const block of entry.blocks ?? []) bubble.append(renderBlock(block, openSource));
  const attach = attachments[entry.attachment];
  if (attach) {
    const attachment = element("div", "attachment");
    const source = button("", "source-link", () => openSource({ doc: "runs" }));
    source.append(icon("file"), element("span", "", fileName), icon("out"));
    source.setAttribute("aria-label", "Открыть " + fileName);
    attachment.append(attach(), source);
    bubble.append(attachment);
  }
  node.append(bubble, metadata(entry, node, bubble));
  return node;
}

export function speakEntry(node) {
  node?.querySelector(".speak")?.click();
}
