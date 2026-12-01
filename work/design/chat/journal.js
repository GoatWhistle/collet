import { comparison } from "./measurements.js";
import { reviewId, reviewReply, reviewThread } from "./review-thread.js";

const key = "template.chat.comparison.v1";
const compareQuestion = "Сравни варианты A и B. Какой выполняется быстрее?";
const conditionsQuestion = "Как считалось среднее время?";
const runsQuestion = "Покажи результаты каждого запуска.";

export function reply(question) {
  const review = reviewReply(question);
  if (review) return { role: "assistant", ...review };
  if (/таблиц|кажд|исходн|строк|покажи запуск/i.test(question)) {
    return { role: "assistant", text: "В каждом из трёх запусков вариант B завершился раньше.", attachment: "table" };
  }
  if (/средн|услови|метод|счита|счит|замер/i.test(question)) {
    return { role: "assistant", text: "Для каждого варианта сложены времена трёх запусков и разделены на три. Все значения в секундах.", attachment: "table" };
  }
  if (/сравн|быстр|вариант|врем|разниц/i.test(question)) {
    return { role: "assistant", text: comparison, attachment: "chart" };
  }
  return { role: "assistant", text: "В примере доступны результаты трёх запусков. Могу сравнить варианты, показать исходную таблицу или объяснить расчёт среднего." };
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

export function loadJournal() {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved?.threads?.some(thread => thread.id === saved.active)) {
      if (!saved.threads.some(thread => thread.id === reviewId)) saved.threads.push(reviewThread());
      return saved;
    }
  } catch {}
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
