import { byId, element } from "./dom.js";
import { fileName } from "./measurements.js";
import { resultsTable } from "./results.js";

export const documents = {
  runs: { file: fileName, icon: "file", summary: "Время каждого запуска в секундах." },
  conditions: {
    file: "conditions.md",
    icon: "text",
    summary: "Как проводились замеры.",
    paragraphs: [
      "Оба варианта запускали на одной машине с одним и тем же входным файлом.",
      "В каждой паре первым шёл A, вторым B. Порядок внутри пар не меняли.",
      "Записывали только длительность в секундах. Память и загрузку машины не измеряли."
    ]
  }
};

const indexes = value => value === undefined || (Array.isArray(value) && value.every(Number.isInteger));

export function validReference(ref) {
  return Object.hasOwn(documents, ref.doc) && typeof ref.where === "string"
    && indexes(ref.rows) && indexes(ref.paragraphs) && (ref.quote === undefined || typeof ref.quote === "string");
}

export function documentIcon(ref) {
  return documents[ref.doc]?.icon ?? "file";
}

function tag(number) {
  const node = element("span", "cite-tag", number);
  node.append(element("span", "sr", " цитируется"));
  return node;
}

function marked(content, quote) {
  const at = quote ? content.indexOf(quote.replace(/[.!?]$/, "")) : -1;
  if (at < 0) return [element("mark", "cited", content)];
  const end = at + quote.replace(/[.!?]$/, "").length;
  return [content.slice(0, at), element("mark", "cited", content.slice(at, end)), content.slice(end)];
}

export function citationLabel(ref) {
  return [documents[ref.doc]?.file, ref.where].filter(Boolean).join(", ");
}

function text(source, ref, number) {
  const body = element("div", "source-text");
  source.paragraphs.forEach((content, index) => {
    const paragraph = element("p");
    if ((ref.paragraphs ?? []).includes(index)) paragraph.append(...(number ? [tag(number)] : []), ...marked(content, ref.quote));
    else paragraph.append(content);
    body.append(paragraph);
  });
  return body;
}

function table(ref, number) {
  const node = resultsTable();
  (ref.rows ?? []).forEach((index, order) => {
    const row = node.tBodies[0]?.rows[index - 1];
    row?.classList.add("cited");
    if (number && order === 0) row?.cells[0].prepend(tag(number));
  });
  return node;
}

export function renderSource(ref = { doc: "runs" }, number = "") {
  const source = documents[ref.doc] ?? documents.runs;
  byId("source-title").textContent = source.file;
  byId("source-summary").textContent = source.summary;
  const content = source.paragraphs ? text(source, ref, number) : table(ref, number);
  byId("source-content").replaceChildren(content);
  return content.querySelector(".cited");
}
