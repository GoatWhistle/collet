import { comparison } from "./measurements.js";
import { averageStats, reviewReply, reviewThread } from "./review-thread.js";
import { validBlock } from "./blocks.js";

const key = "template.chat.v2";
const legacyKeys = ["template.chat.comparison.v1"];
const compareQuestion = "Сравни варианты A и B. Какой быстрее?";
const conditionsQuestion = "Как считалось среднее время?";
const runsQuestion = "Покажи результаты каждого запуска";

export function reply(question) {
  const review = reviewReply(question);
  if (review) return { role: "assistant", ...review };
  if (/уверен|точно|надёжн|надежн|почему/i.test(question)) {
    return { role: "assistant", text: "Вывод держится на трёх парах с одним входным файлом [1].", blocks: [
      { kind: "doubts", confidence: "medium", items: ["Порядок запуска в парах не чередовали.", "Других входных файлов не было."] },
      { kind: "sources", items: [{ doc: "conditions", where: "абзацы 1–2", paragraphs: [0, 1] }] }
    ] };
  }
  if (/средн|услови|метод|счита|замер/i.test(question)) {
    return { role: "assistant", text: "Время трёх запусков каждого варианта сложено и поделено на три [1]. Машина и входной файл у всех запусков одни и те же [2].", blocks: [
      { ...averageStats, items: averageStats.items.slice(0, 2) },
      { kind: "sources", items: [{ doc: "runs", where: "строки 1–3", rows: [1, 2, 3] }, { doc: "conditions", where: "абзац 1", paragraphs: [0] }] }
    ] };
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
const attachments = new Set(["chart", "bars", "table"]);
const isText = value => typeof value === "string";

function cleanEntry(entry) {
  if (!entry || !roles.has(entry.role) || !isText(entry.text)) return null;
  const clean = { role: entry.role, text: entry.text, time: isText(entry.time) ? entry.time : "" };
  const blocks = Array.isArray(entry.blocks) ? entry.blocks.filter(validBlock) : [];
  if (blocks.length) clean.blocks = blocks;
  if (attachments.has(entry.attachment)) clean.attachment = entry.attachment;
  return clean;
}

function cleanThread(thread) {
  if (!thread || ![thread.id, thread.title, thread.group].every(isText) || !Array.isArray(thread.entries)) return null;
  const entries = thread.entries.map(cleanEntry).filter(Boolean);
  return { id: thread.id, title: thread.title, group: thread.group, draft: isText(thread.draft) ? thread.draft : "", entries };
}

function read(name) {
  let raw = null;
  try {
    raw = localStorage.getItem(name);
    const saved = JSON.parse(raw);
    const threads = (saved?.threads ?? []).map(cleanThread).filter(Boolean);
    if (!threads.length) throw new Error("empty");
    return { active: threads.some(thread => thread.id === saved.active) ? saved.active : threads[0].id, threads };
  } catch {
    if (raw) {
      try {
        localStorage.setItem(name + ".unreadable", raw);
      } catch {}
    }
    return null;
  }
}

function refreshed(saved) {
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
  if (saved) return refreshed(saved);
  for (const legacy of legacyKeys) {
    const old = read(legacy);
    if (!old) continue;
    const state = refreshed(old);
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
