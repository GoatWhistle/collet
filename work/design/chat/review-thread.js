import { averages, fileName, runs, seconds } from "./measurements.js";

export const reviewId = "review";
const [a, b] = averages;
const gap = a - b;
const percent = new Intl.NumberFormat("ru", { style: "percent" }).format(gap / a);
const slowest = runs.at(-1);
const firstTwo = column => seconds((runs[0][column] + runs[1][column]) / 2);
const runsRef = (where, rows) => ({ doc: "runs", where, rows });
const conditionsRef = (where, paragraphs, quote) => ({ doc: "conditions", where, paragraphs, ...(quote ? { quote } : {}) });
export const averageStats = { kind: "stats", items: [
  { label: "Среднее A", value: seconds(a) },
  { label: "Среднее B", value: seconds(b) },
  { label: "Разница", value: seconds(gap) },
  { label: "Выигрыш", value: percent }
] };
const verdict = cite => `В трёх парных запусках вариант B работал в среднем ${seconds(b)} против ${seconds(a)} у A, то есть на ${percent} быстрее${cite}.`;
const conclusion = verdict("");
const span = column => runs.map(row => row[column]);
const handoffStats = { kind: "stats", items: [
  { label: "Пар запусков", value: String(runs.length) },
  { label: "Разрыв в паре", value: seconds(gap) },
  { label: "Запуски A", value: Math.min(...span(0)) + "–" + seconds(Math.max(...span(0))) },
  { label: "Запуски B", value: Math.min(...span(1)) + "–" + seconds(Math.max(...span(1))) }
] };

const turns = [
  ["Какой вариант взять для следующего прогона?", {
    text: "Вариант B: он закончил раньше в каждом из трёх запусков [1].",
    blocks: [{ kind: "sources", items: [runsRef("строки 1–3", [1, 2, 3])] }]
  }],
  ["Насколько раньше?", {
    text: "Запуски становились длиннее, а разрыв внутри пары не менялся.", attachment: "chart"
  }],
  ["Покажи исходные числа.", {
    text: `Три строки из ${fileName}, по одной паре в строке.`, attachment: "table"
  }],
  ["А в среднем?", {
    text: `${seconds(a)} у A и ${seconds(b)} у B. Самый медленный запуск B быстрее самого быстрого запуска A.`, attachment: "bars"
  }],
  ["Сколько это в процентах от A?", {
    text: `${percent}: разницу ${seconds(gap)} делим на исходные ${seconds(a)}.`,
    blocks: [{ kind: "scale", label: "Выигрыш B относительно A", value: Math.round(gap / a * 100), zones: [
      { until: 5, label: "незаметно" }, { until: 20, label: "заметно" }, { until: 50, label: "сильно" }
    ] }]
  }],
  ["Можно написать «вдвое быстрее»?", {
    text: `Нет. Для этого B должен был уложиться в ${seconds(a / 2)}.`
  }],
  ["Какой запуск самый медленный?", {
    text: `Третий: ${seconds(slowest[0])} у A и ${seconds(slowest[1])} у B [1].`,
    blocks: [{ kind: "sources", items: [runsRef("строка 3", [3])] }]
  }],
  ["Почему оба замедлились?", {
    text: "По этим данным причину не установить: в таблице только длительность [1], а условия описаны без подробностей [2].",
    blocks: [
      { kind: "doubts", confidence: "low", items: [
        "Неизвестно, менялся ли объём входных данных от пары к паре.",
        "A всегда шёл первым, поэтому B мог выигрывать на прогретом кэше.",
        "Фоновая нагрузка на машину не записана."
      ] },
      { kind: "sources", items: [runsRef("строки 1–3", [1, 2, 3]), conditionsRef("абзац 2", [1], "В каждой паре первым шёл A, вторым B.")] }
    ]
  }],
  ["А без последнего запуска?", {
    text: `${firstTwo(0)} у A и ${firstTwo(1)} у B. Вывод тот же.`
  }],
  ["Хочу проверить разницы в консоли.", {
    text: "Вставьте в консоль браузера:",
    blocks: [{ kind: "code", text: `const runs = ${JSON.stringify(runs)};\nruns.map(([a, b]) => a - b);` }]
  }],
  ["Что должно получиться?", {
    text: `[${runs.map(([left, right]) => left - right).join(", ")}], в том же порядке, что в файле.`
  }],
  ["А по памяти B тоже лучше?", {
    text: "Неизвестно: память в этой серии не измеряли [1].",
    blocks: [{ kind: "sources", items: [conditionsRef("абзац 3", [2])] }]
  }],
  ["Как спланировать повтор?", {
    text: "Сохранить пары и чередовать порядок внутри них.",
    blocks: [{ kind: "steps", items: ["Взять один входной файл для обоих вариантов.", "В нечётных парах запускать сначала A, в чётных сначала B.", "Записывать время, пиковую память и порядок запуска.", "Сравнить разницы внутри пар и их разброс."] }]
  }],
  ["Что приложить к таблице, чтобы её поняли через неделю?", {
    text: "Имя входного файла, версию программы и параметры машины. Единицы лучше подписать прямо в заголовках столбцов."
  }],
  ["Дай фразу для отчёта.", {
    text: "Например:",
    blocks: [{ kind: "quote", text: conclusion }]
  }],
  ["А подпись под график покороче?", {
    text: `«Вариант B быстрее A на ${seconds(gap)} в каждом запуске».`
  }],
  ["Можно брать B для любых данных?", {
    text: "Пока только для следующего теста.",
    blocks: [{ kind: "doubts", confidence: "medium", items: [
      "Проверен один входной файл, на других размерах картина может отличаться.",
      "Три пары не дают оценить разброс."
    ] }]
  }],
  ["Собери итог для коллеги, который пропустил обсуждение.", {
    text: verdict(" [1]") + " Дальше стоит повторить пары с чередованием порядка на входах разного размера.",
    blocks: [
      handoffStats,
      { kind: "doubts", confidence: "medium", items: ["Память и нагрузку машины не измеряли.", "Порядок внутри пар не чередовали."] },
      { kind: "sources", items: [runsRef("строки 1–3", [1, 2, 3])] }
    ]
  }]
];

export function reviewReply(question) {
  return turns.find(([text]) => question === text)?.[1];
}

export function reviewThread() {
  const entries = turns.flatMap(([question, answer], index) => {
    const time = "11:" + String(12 + index).padStart(2, "0");
    const response = index === turns.length - 1 ? { role: "error", text: question } : { role: "assistant", ...answer };
    return [{ role: "user", text: question, time }, { ...response, time }];
  });
  return { id: reviewId, title: "Разбор измерений", group: "Примеры", draft: "", entries };
}
