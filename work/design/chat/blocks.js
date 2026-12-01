import { button, element, icon } from "./dom.js";
import { citationLabel, documentIcon, validReference } from "./sources.js";

const confidenceNames = { low: "низкая", medium: "средняя", high: "высокая" };
const percent = new Intl.NumberFormat("ru", { style: "percent", maximumFractionDigits: 0 });
const boundary = /((?<=[.!?…»])\s+(?=[«A-ZА-ЯЁ]))/u;
const isText = value => typeof value === "string";
const texts = value => Array.isArray(value) && value.length > 0 && value.every(isText);
const records = (value, check) => Array.isArray(value) && value.length > 0 && value.every(item => item && check(item));

const rules = {
  list: block => texts(block.items),
  steps: block => texts(block.items),
  quote: block => isText(block.text),
  code: block => isText(block.text),
  sources: block => records(block.items, validReference),
  stats: block => records(block.items, item => isText(item.label) && isText(item.value)),
  scale: block => isText(block.label) && Number.isFinite(block.value)
    && records(block.zones, zone => Number.isFinite(zone.until) && isText(zone.label)),
  doubts: block => texts(block.items) && Object.hasOwn(confidenceNames, block.confidence)
};

export const richKinds = new Set(["sources", "stats", "scale", "doubts"]);

export function validBlock(block) {
  return Boolean(block) && Object.hasOwn(rules, block.kind) && rules[block.kind](block);
}

function cite(number, ref, openSource) {
  const control = button(number, "cite", () => openSource(ref, control));
  control.dataset.number = number;
  control.setAttribute("aria-label", "Источник " + number + ": " + citationLabel(ref));
  control.title = citationLabel(ref);
  return control;
}

export function prose(text, sources, openSource) {
  const paragraph = element("p", "prose");
  text.split(boundary).forEach((part, index) => {
    if (index % 2) return paragraph.append(part);
    const say = element("span", "say");
    for (const piece of part.split(/(\[\d+\])/)) {
      const number = /^\[(\d+)\]$/.exec(piece)?.[1];
      const ref = number ? sources?.[Number(number) - 1] : null;
      if (ref && say.lastChild?.nodeType === Node.TEXT_NODE) say.lastChild.textContent = say.lastChild.textContent.trimEnd();
      say.append(ref ? cite(number, ref, openSource) : piece);
    }
    paragraph.append(say);
  });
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
  block.items.forEach((ref, index) => {
    const item = element("li");
    const open = button("", "source-ref", () => openSource(ref, open));
    open.dataset.number = String(index + 1);
    open.append(icon(documentIcon(ref)), element("span", "", citationLabel(ref)));
    item.append(open);
    if (ref.quote) item.append(element("q", "source-quote", ref.quote));
    node.append(item);
  });
  return node;
}

function stats(block) {
  const node = element("dl", "stats say");
  node.dataset.say = block.items.map(item => item.label + " " + item.value).join(", ") + ".";
  for (const item of block.items) {
    const cell = element("div");
    cell.append(element("dt", "", item.label), element("dd", "", item.value));
    node.append(cell);
  }
  return node;
}

function zoneOf(block) {
  return block.zones.find(item => block.value <= item.until) ?? block.zones.at(-1);
}

function range(zones, index) {
  const from = index ? zones[index - 1].until : 0;
  if (index === 0) return "до " + percent.format(zones[0].until / 100);
  if (index === zones.length - 1) return "от " + percent.format(from / 100);
  return from + "–" + percent.format(zones[index].until / 100);
}

function scale(block) {
  const node = element("div", "scale say");
  const zone = zoneOf(block);
  const value = percent.format(block.value / 100);
  node.dataset.say = block.label + ": " + value + ", " + zone.label + ".";
  const head = element("div", "scale-head");
  head.append(element("span", "", block.label), element("strong", "", zone.label));
  const track = element("div", "scale-track");
  const top = block.zones.at(-1).until;
  for (const [name, content] of Object.entries({ role: "meter", "aria-label": block.label, "aria-valuemin": "0", "aria-valuemax": String(top), "aria-valuenow": String(block.value), "aria-valuetext": value + ", " + zone.label })) {
    track.setAttribute(name, content);
  }
  const legend = element("div", "scale-legend");
  legend.setAttribute("aria-hidden", "true");
  block.zones.forEach((item, index) => {
    const current = item === zone;
    track.append(element("span", current ? "zone current" : "zone"));
    const caption = element("span", current ? "current" : "");
    caption.append(element("b", "", item.label), element("small", "", range(block.zones, index)));
    legend.append(caption);
    if (!current) return;
    const from = index ? block.zones[index - 1].until : 0;
    const within = Math.min(1, Math.max(0, (block.value - from) / Math.max(item.until - from, 1)));
    const marker = element("span", "scale-marker");
    marker.style.insetInlineStart = (index + within) * 100 / block.zones.length + "%";
    marker.append(element("b", "", value));
    track.append(marker);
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
  head.append(title, element("span", "confidence say", "Уверенность в выводе: " + confidenceNames[block.confidence]));
  node.append(head, list({ kind: "list", items: block.items }));
  return node;
}

const renderers = { list, steps: list, code, sources: sourceList, stats, scale, doubts, quote: block => element("blockquote", "reply-quote say", block.text) };

export function renderBlock(block, openSource) {
  return renderers[block.kind](block, openSource);
}

const writers = {
  list: block => block.items.map(item => "- " + item).join("\n"),
  steps: block => block.items.map((item, index) => index + 1 + ". " + item).join("\n"),
  sources: block => "Источники:\n" + block.items.map((ref, index) => `[${index + 1}] ${citationLabel(ref)}` + (ref.quote ? `: «${ref.quote}»` : "")).join("\n"),
  stats: block => block.items.map(item => item.label + ": " + item.value).join("\n"),
  scale: block => `${block.label}: ${percent.format(block.value / 100)}, ${zoneOf(block).label}`,
  doubts: block => `Сомнения (уверенность в выводе ${confidenceNames[block.confidence]}):\n` + block.items.map(item => "- " + item).join("\n")
};

export function blockText(block) {
  return Object.hasOwn(writers, block.kind) ? writers[block.kind](block) : block.text;
}
