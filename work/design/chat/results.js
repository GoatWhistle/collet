import { averages, fileName, runs, seconds } from "./measurements.js";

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
    for (const value of [index + 1, ...values.map(seconds)]) row.insertCell().textContent = value;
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
      point.setAttribute("aria-label", "Вариант " + variant + ": " + seconds(value));
      track.append(point);
    }
    row.append(label, track);
    figure.append(row);
  });
  return figure;
}

export function bars() {
  const figure = document.createElement("figure");
  figure.className = "chart bars";
  const caption = document.createElement("figcaption");
  caption.append("Среднее и разброс");
  const detail = document.createElement("span");
  detail.textContent = "секунды";
  caption.append(detail);
  figure.append(caption);
  const limit = Math.ceil(Math.max(...runs.flat()) / 5) * 5;
  const share = value => value / limit * 100 + "%";
  [0, 1].forEach(column => {
    const values = runs.map(row => row[column]);
    const row = document.createElement("div");
    row.className = "plot-row series-" + "AB"[column];
    const label = document.createElement("span");
    label.textContent = labels[column + 1];
    const track = document.createElement("div");
    track.className = "bar-track";
    track.setAttribute("role", "img");
    track.setAttribute("aria-label", labels[column + 1] + ": среднее " + seconds(averages[column]) + ", от " + seconds(Math.min(...values)) + " до " + seconds(Math.max(...values)));
    const bar = document.createElement("span");
    bar.className = "bar-fill";
    bar.style.width = share(averages[column]);
    const spread = document.createElement("span");
    spread.className = "spread";
    spread.style.left = share(Math.min(...values));
    spread.style.width = (Math.max(...values) - Math.min(...values)) / limit * 100 + "%";
    const value = document.createElement("b");
    value.textContent = String(averages[column]);
    value.style.left = share(Math.max(...values));
    track.append(bar, spread, value);
    row.append(label, track);
    figure.append(row);
  });
  const axis = document.createElement("div");
  axis.className = "axis";
  axis.setAttribute("aria-hidden", "true");
  for (let tick = 0; tick <= limit; tick += 5) {
    const mark = document.createElement("span");
    mark.textContent = String(tick);
    mark.style.left = share(tick);
    axis.append(mark);
  }
  figure.append(axis);
  return figure;
}

export function copyResult(type) {
  if (type === "bars") return [0, 1].map(column => labels[column + 1] + ": среднее " + seconds(averages[column]) + ", от " + seconds(Math.min(...runs.map(row => row[column]))) + " до " + seconds(Math.max(...runs.map(row => row[column])))).join("\n");
  if (type === "chart") return [copyResult("table"), "Среднее: A " + seconds(averages[0]) + ", B " + seconds(averages[1]) + ".", "Источник: " + fileName].join("\n");
  if (type === "table") return [labels, ...runs.map((values, index) => [index + 1, ...values.map(seconds)])].map(row => row.join("\t")).join("\n");
  return "";
}
