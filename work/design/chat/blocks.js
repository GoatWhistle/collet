import { button, element, icon } from "./dom.js";
import { citationLabel } from "./sources.js";

const confidenceNames = { low: "низкая", medium: "средняя", high: "высокая" };
const confidenceSteps = { low: 1, medium: 2, high: 3 };
const percent = new Intl.NumberFormat("ru", { style: "percent", maximumFractionDigits: 0 });
const sentence = /(?<=[.!?…»])\s+(?=[«A-ZА-ЯЁ0-9[])/u;

export function prose(text, sources, openSource) {
  const paragraph = element("p", "prose");
  for (const part of text.split(sentence)) {
    const say = element("span", "say");
    for (const piece of part.split(/(\[\d+\])/)) {
      const ref = /^\[(\d+)\]$/.exec(piece) ? sources?.[Number(piece.slice(1, -1)) - 1] : null;
      if (!ref) {
        if (piece) say.append(piece);
        continue;
      }
      const cite = button(piece.slice(1, -1), "cite", () => openSource(ref));
      cite.setAttribute("aria-label", "Источник: " + citationLabel(ref));
      cite.title = citationLabel(ref);
      say.append(cite);
    }
    paragraph.append(say, " ");
  }
  paragraph.lastChild.remove();
  return paragraph;
}

function list(block) {
  const node = element(block.kind === "steps" ? "ol" : "ul", "reply-list");
  for (const item of block.items) node.append(element("li", "say", item));
  return node;
}

function code(block) {
  const pre = element("pre", "reply-code");
  pre.tabIndex = 0;
  pre.setAttribute("role", "region");
  pre.setAttribute("aria-label", "Пример кода");
  pre.append(element("code", "", block.text));
  return pre;
}

function sourceList(block, openSource) {
  const node = element("ol", "sources");
  node.setAttribute("aria-label", "Источники");
  block.items.forEach(ref => {
    const item = element("li");
    const open = button("", "source-ref", () => openSource(ref));
    open.append(icon("file"), element("span", "", citationLabel(ref)));
    item.append(open);
    if (ref.quote) item.append(element("q", "source-quote", ref.quote));
    node.append(item);
  });
  return node;
}

function stats(block) {
  const node = element("dl", "stats");
  for (const item of block.items) {
    const cell = element("div");
    cell.append(element("dt", "", item.label), element("dd", "", item.value));
    node.append(cell);
  }
  return node;
}

function scale(block) {
  const node = element("div", "scale");
  const head = element("div", "scale-head");
  head.append(element("span", "", block.label), element("strong", "", percent.format(block.value / 100)));
  const track = element("div", "scale-track");
  const zone = block.zones.find(item => block.value <= item.until) ?? block.zones.at(-1);
  track.setAttribute("role", "meter");
  track.setAttribute("aria-label", block.label);
  track.setAttribute("aria-valuemin", "0");
  track.setAttribute("aria-valuemax", String(block.max));
  track.setAttribute("aria-valuenow", String(block.value));
  track.setAttribute("aria-valuetext", percent.format(block.value / 100) + ", " + zone.label);
  const legend = element("div", "scale-legend");
  legend.setAttribute("aria-hidden", "true");
  const width = 100 / block.zones.length;
  let from = 0;
  block.zones.forEach((item, index) => {
    const current = item === zone;
    track.append(element("span", current ? "zone current" : "zone"));
    const caption = element("span", current ? "current" : "");
    const range = index === 0 ? "до " + percent.format(item.until / 100) : index === block.zones.length - 1 ? "от " + percent.format(from / 100) : from + "–" + percent.format(item.until / 100);
    caption.append(element("b", "", item.label), element("small", "", range));
    legend.append(caption);
    if (current) {
      const within = Math.min(1, Math.max(0, (block.value - from) / (item.until - from)));
      const marker = element("span", "scale-marker");
      marker.style.insetInlineStart = (index + within) * width + "%";
      track.append(marker);
    }
    from = item.until;
  });
  node.append(head, track, legend);
  return node;
}

function doubts(block) {
  const node = element("div", "doubts");
  node.setAttribute("role", "note");
  node.setAttribute("aria-label", "Сомнения");
  const head = element("div", "doubts-head");
  const title = element("strong", "say", "Сомнения");
  title.prepend(icon("question"));
  const level = element("span", "confidence");
  const steps = element("span", "steps");
  steps.setAttribute("aria-hidden", "true");
  for (let step = 1; step <= 3; step += 1) steps.append(element("i", step <= confidenceSteps[block.confidence] ? "on" : ""));
  level.append("Уверенность: " + confidenceNames[block.confidence], steps);
  head.append(title, level);
  const items = element("ul", "reply-list");
  for (const item of block.items) items.append(element("li", "say", item));
  node.append(head, items);
  return node;
}

export function renderBlock(block, openSource) {
  if (block.kind === "list" || block.kind === "steps") return list(block);
  if (block.kind === "quote") return element("blockquote", "reply-quote say", block.text);
  if (block.kind === "code") return code(block);
  if (block.kind === "sources") return sourceList(block, openSource);
  if (block.kind === "stats") return stats(block);
  if (block.kind === "scale") return scale(block);
  if (block.kind === "doubts") return doubts(block);
  return element("p", "", block.text ?? "");
}

export function blockText(block) {
  if (block.kind === "list" || block.kind === "steps") return block.items.map((item, index) => (block.kind === "steps" ? index + 1 + ". " : "- ") + item).join("\n");
  if (block.kind === "sources") return "Источники:\n" + block.items.map((ref, index) => `[${index + 1}] ${citationLabel(ref)}`).join("\n");
  if (block.kind === "stats") return block.items.map(item => item.label + ": " + item.value).join("\n");
  if (block.kind === "scale") return block.label + ": " + percent.format(block.value / 100);
  if (block.kind === "doubts") return `Сомнения (уверенность ${confidenceNames[block.confidence]}):\n` + block.items.map(item => "- " + item).join("\n");
  return block.text ?? "";
}

export const blockKinds = new Set(["list", "steps", "quote", "code", "sources", "stats", "scale", "doubts"]);
