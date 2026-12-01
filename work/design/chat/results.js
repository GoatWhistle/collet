import { averages, fileName, runs } from "./measurements.js";

const labels = ["Запуск", "Вариант A", "Вариант B"];

export function resultsTable() {
  const table = document.createElement("table");
  table.setAttribute("aria-label", "Время выполнения каждого варианта в секундах");
  const heading = table.createTHead().insertRow();
  for (const label of labels) {
    const th = document.createElement("th");
    th.scope = "col";
    th.textContent = label;
    heading.append(th);
  }
  const body = table.createTBody();
  runs.forEach((values, index) => {
    const row = body.insertRow();
    for (const value of [index + 1, ...values.map(number => number + " с")]) row.insertCell().textContent = value;
  });
  return table;
}

export function chart() {
  const figure = document.createElement("figure");
  figure.className = "chart";
  const caption = document.createElement("figcaption");
  caption.append("Время по запускам");
  const detail = document.createElement("span");
  detail.textContent = "секунды";
  caption.append(detail);
  figure.append(caption);
  const legend = document.createElement("div");
  legend.className = "legend";
  for (const variant of ["A", "B"]) {
    const key = document.createElement("span");
    key.className = "series-" + variant;
    key.textContent = "Вариант " + variant;
    legend.append(key);
  }
  figure.append(legend);
  const low = Math.min(...runs.flat()) - 1;
  const high = Math.max(...runs.flat()) + 1;
  const position = value => (value - low) / (high - low) * 100;
  runs.forEach(([a, b], index) => {
    const row = document.createElement("div");
    row.className = "plot-row";
    const label = document.createElement("span");
    label.textContent = "Запуск " + (index + 1);
    const track = document.createElement("div");
    track.className = "track";
    const interval = document.createElement("span");
    interval.className = "interval";
    interval.style.left = position(Math.min(a, b)) + "%";
    interval.style.width = Math.abs(position(a) - position(b)) + "%";
    track.append(interval);
    for (const [variant, value] of [["A", a], ["B", b]]) {
      const point = document.createElement("span");
      point.className = "point series-" + variant;
      point.style.left = position(value) + "%";
      const number = document.createElement("b");
      number.textContent = String(value);
      point.append(number);
      point.setAttribute("aria-label", variant + ": " + value + " с");
      track.append(point);
    }
    row.append(label, track);
    figure.append(row);
  });
  return figure;
}

export function copyResult(type) {
  if (type === "chart") return [copyResult("table"), "Среднее время для A: " + averages[0] + " с, для B: " + averages[1] + " с.", "Источник: " + fileName].join("\n");
  if (type === "table") return [labels, ...runs.map((values, index) => [index + 1, ...values.map(value => value + " с")])].map(row => row.join("\t")).join("\n");
  return "";
}
