import { comparison } from "./measurements.js";
import { reviewId, reviewReply, reviewThread } from "./review-thread.js";

const key = "template.chat.v2";
const legacyKeys = ["template.chat.comparison.v1"];
const compareQuestion = "Сравни варианты A и B. Какой быстрее?";
const conditionsQuestion = "Как считалось среднее время?";
const runsQuestion = "Покажи результаты каждого запуска";

export function reply(question) {
  const review = reviewReply(question);
  if (review) return { role: "assistant", ...review };
  if (/таблиц|кажд|исходн|строк|запуск/i.test(question)) {
    return { role: "assistant", text: "В каждом запуске B закончил раньше A.", attachment: "table" };
  }
  if (/средн|услови|метод|счита|замер/i.test(question)) {
    return { role: "assistant", text: "Время трёх запусков каждого варианта сложено и поделено на три.", attachment: "table" };
  }
  if (/сравн|быстр|вариант|врем|разниц/i.test(question)) {
    return { role: "assistant", text: comparison, attachment: "chart" };
  }
  return { role: "assistant", text: "Здесь есть только время трёх запусков. Могу сравнить варианты, показать таблицу или объяснить расчёт среднего." };
}

function seed() {
  return { active: "comparison", threads: [
    { id: "comparison", title: "Сравнение вариантов", group: "Сегодня", draft: "", entries: [
      { role: "user", text: compareQuestion, time: "10:42" }, { ...reply(compareQuestion), time: "10:42" }
    ] },
    { id: "method", title: "Условия сравнения", group: "Ранее", draft: "", entries: [
      { role: "user", text: conditionsQuestion, time: "16:08" }, { role: "error", text: conditionsQuestion, time: "16:08" }
    ] },
    { id: "runs", title: "Исходные измерения", group: "Ранее", draft: "", entries: [
      { role: "user", text: runsQuestion, time: "14:12" }, { ...reply(runsQuestion), time: "14:12" }
    ] },
    reviewThread()
  ] };
}

function read(name) {
  try {
    const saved = JSON.parse(localStorage.getItem(name));
    return Array.isArray(saved?.threads) && saved.threads.every(thread => Array.isArray(thread?.entries)) ? saved : null;
  } catch {
    return null;
  }
}

function migrate(saved) {
  const fresh = seed();
  const seeded = new Set(fresh.threads.map(thread => thread.id));
  const own = saved.threads.filter(thread => !seeded.has(thread.id));
  for (const thread of fresh.threads) {
    thread.draft = saved.threads.find(old => old.id === thread.id)?.draft ?? "";
  }
  const threads = [...own, ...fresh.threads];
  return { active: threads.some(thread => thread.id === saved.active) ? saved.active : fresh.active, threads };
}

export function loadJournal() {
  const saved = read(key);
  if (saved?.threads.some(thread => thread.id === saved.active)) {
    if (!saved.threads.some(thread => thread.id === reviewId)) saved.threads.push(reviewThread());
    return saved;
  }
  for (const legacy of legacyKeys) {
    const old = read(legacy);
    if (old) return migrate(old);
  }
  return seed();
}

export function saveJournal(state) {
  try {
    localStorage.setItem(key, JSON.stringify(state));
  } catch {
    return false;
  }
  return true;
}

export function now() {
  return new Intl.DateTimeFormat("ru", { hour: "2-digit", minute: "2-digit" }).format(new Date());
}
