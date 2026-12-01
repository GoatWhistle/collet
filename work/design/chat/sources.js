import { byId, element } from "./dom.js";
import { fileName } from "./measurements.js";
import { resultsTable } from "./results.js";

export const documents = {
  runs: { file: fileName, summary: "Время каждого запуска в секундах." },
  conditions: {
    file: "conditions.md",
    summary: "Как проводились замеры.",
    paragraphs: [
      "Оба варианта запускали на одной машине с одним и тем же входным файлом.",
      "В каждой паре первым шёл A, вторым B. Порядок внутри пар не меняли.",
      "Записывали только длительность в секундах. Память и загрузку машины не измеряли."
    ]
  }
};

export function citationLabel(ref) {
  const document = documents[ref.doc];
  return document ? [document.file, ref.where].filter(Boolean).join(", ") : ref.where ?? "";
}

function paragraphs(document, cited) {
  const body = element("div", "source-text");
  document.paragraphs.forEach((text, index) => {
    const paragraph = element("p", "", "");
    if (index === cited) {
      const mark = element("mark", "cited", text);
      paragraph.append(mark);
    } else paragraph.textContent = text;
    body.append(paragraph);
  });
  return body;
}

function table(rows) {
  const node = resultsTable();
  for (const row of rows ?? []) node.tBodies[0]?.rows[row - 1]?.classList.add("cited");
  return node;
}

export function renderSource(ref = { doc: "runs" }) {
  const document = documents[ref.doc] ?? documents.runs;
  byId("source-title").textContent = document.file;
  byId("source-summary").textContent = document.summary;
  const content = document.paragraphs ? paragraphs(document, ref.paragraph) : table(ref.rows);
  byId("source-content").replaceChildren(content);
  return content.querySelector(".cited");
}
