import { averages, fileName, runs, seconds } from "./measurements.js";

export const reviewId = "review";
const [a, b] = averages;
const gap = a - b;
const percent = new Intl.NumberFormat("ru", { style: "percent" }).format(gap / a);
const slowest = runs.at(-1);
const firstTwo = column => seconds((runs[0][column] + runs[1][column]) / 2);
const conclusion = `В трёх парных запусках вариант B работал в среднем ${seconds(b)} против ${seconds(a)} у A, то есть на ${percent} быстрее.`;

const turns = [
  ["Какой вариант взять для следующего прогона?", {
    text: "Вариант B: он закончил раньше в каждом из трёх запусков."
  }],
  ["Насколько раньше?", {
    text: "Запуски становились длиннее, а разрыв внутри пары не менялся.", attachment: "chart"
  }],
  ["Покажи исходные числа.", {
    text: `Три строки из ${fileName}, по одной паре в строке.`, attachment: "table"
  }],
  ["А в среднем?", {
    text: `${seconds(a)} у A и ${seconds(b)} у B.`
  }],
  ["Сколько это в процентах от A?", {
    text: `${percent}. Разницу ${seconds(gap)} делим на исходные ${seconds(a)}.`
  }],
  ["Можно написать «вдвое быстрее»?", {
    text: `Нет. Для этого B должен был уложиться в ${seconds(a / 2)}.`
  }],
  ["Какой запуск самый медленный?", {
    text: `Третий: ${seconds(slowest[0])} у A и ${seconds(slowest[1])} у B.`
  }],
  ["Почему оба замедлились?", {
    text: "В таблице только длительность, причину по ней не установить. Перед повтором стоит проверить:",
    blocks: [{ kind: "list", items: ["менялся ли объём входных данных;", "в каком порядке запускали A и B;", "что ещё работало на машине."] }]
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
    text: "Неизвестно: память в этой серии не замеряли."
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
    text: "Пока только для следующего теста. Для общего вывода нужны входные файлы разного размера."
  }],
  ["Собери итог для коллеги, который пропустил обсуждение.", {
    text: conclusion,
    blocks: [{ kind: "list", items: [`Источник: ${fileName}.`, "Память и нагрузку машины не измеряли.", "Дальше: повторить пары на входах разного размера."] }]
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
