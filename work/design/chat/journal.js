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
  if (/средн|услови|метод|счита|замер/i.test(question)) {
    return { role: "assistant", text: "Время трёх запусков каждого варианта сложено и поделено на три.", attachment: "table" };
  }
  if (/сравн|быстр|вариант|врем|разниц/i.test(question)) {
    return { role: "assistant", text: comparison, attachment: "chart" };
  }
  if (/таблиц|кажд|исходн|строк|запуск/i.test(question)) {
    return { role: "assistant", text: "В каждом запуске вариант B закончил раньше A.", attachment: "table" };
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

const roles = new Set(["user", "assistant", "error"]);
const isText = value => typeof value === "string";
const validBlock = block => block && (Array.isArray(block.items) ? block.items.every(isText) : isText(block.text));
const validEntry = entry => entry && roles.has(entry.role) && isText(entry.text) && (entry.blocks ?? []).every?.(validBlock);
const validThread = thread => thread && [thread.id, thread.title, thread.group].every(isText)
  && Array.isArray(thread.entries) && thread.entries.every(validEntry);

function read(name) {
  try {
    const saved = JSON.parse(localStorage.getItem(name));
    if (!Array.isArray(saved?.threads) || !saved.threads.length || !saved.threads.every(validThread)) return null;
    for (const thread of saved.threads) thread.draft = isText(thread.draft) ? thread.draft : "";
    if (!saved.threads.some(thread => thread.id === saved.active)) saved.active = saved.threads[0].id;
    return saved;
  } catch {
    return null;
  }
}

function migrate(saved) {
  const fresh = seed();
  const seeded = new Set(fresh.threads.map(thread => thread.id));
  const own = saved.threads.filter(thread => !seeded.has(thread.id));
  const kept = fresh.threads.map(thread => {
    const old = saved.threads.find(candidate => candidate.id === thread.id);
    if (!old) return thread;
    const touched = old.entries.length !== thread.entries.length || old.entries.some((entry, index) => entry.role !== thread.entries[index].role);
    return touched ? old : { ...thread, draft: old.draft };
  });
  const threads = [...own, ...kept];
  return { active: threads.some(thread => thread.id === saved.active) ? saved.active : fresh.active, threads };
}

export function loadJournal() {
  const saved = read(key);
  if (saved) {
    if (!saved.threads.some(thread => thread.id === reviewId)) saved.threads.push(reviewThread());
    return saved;
  }
  for (const legacy of legacyKeys) {
    const old = read(legacy);
    if (!old) continue;
    const state = migrate(old);
    saveJournal(state);
    return state;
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
