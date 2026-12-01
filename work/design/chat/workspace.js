import { resultsTable } from "./results.js";
import { appear } from "./motion.js";
import { announce, bindMessageDetails, button, byId, element, renderEntry } from "./entries.js";
import { loadJournal, now, reply, saveJournal } from "./journal.js";
import { reviewId } from "./review-thread.js";
import { bindSurface, dismissHistory, openSource } from "./surface.js";

const state = loadJournal();
const thread = () => state.threads.find(item => item.id === state.active);
const draft = byId("draft");
const scroll = byId("scroll");
const conversation = document.querySelector(".conversation");
const phone = matchMedia("(max-width: 720px)");

function persist() {
  if (!saveJournal(state)) announce("Доступ к хранилищу закрыт. Диалог сохранится до обновления страницы.");
}

function sizeDraft() {
  draft.style.height = "auto";
  draft.style.height = Math.min(draft.scrollHeight, 124) + "px";
  byId("send").disabled = !draft.value.trim();
}

let composerWidth = 0;
new ResizeObserver(([entry]) => {
  const width = entry.contentRect.width;
  if (width > 0 && width !== composerWidth) {
    composerWidth = width;
    sizeDraft();
  }
}).observe(byId("composer"));

function showThreads() {
  const list = byId("threads");
  list.replaceChildren();
  const visible = state.threads.filter(item => item.entries.length || item.draft.trim());
  for (const group of new Set(visible.map(item => item.group))) {
    list.append(element("h2", "", group));
    for (const item of visible.filter(candidate => candidate.group === group)) {
      const select = button("", "thread", () => {
        state.active = item.id;
        dismissHistory();
        persist();
        render();
        appear(byId("messages"), "none", "--dur-fast");
        byId("title").focus();
      });
      select.append(element("span", "", item.entries.length ? item.title : item.draft.trim()));
      select.setAttribute("aria-current", String(item.id === state.active));
      list.append(select);
    }
  }
}

function retry(index) {
  const active = thread();
  const answer = { ...reply(active.entries[index].text), time: now() };
  active.entries[index] = answer;
  persist();
  const previous = byId("messages").children[index];
  const replacement = renderEntry(answer, openSource);
  previous.replaceWith(replacement);
  replacement.tabIndex = -1;
  replacement.focus({ preventScroll: true });
  appear(replacement);
  announce("Получен ответ");
}

function render() {
  const active = thread();
  byId("title").textContent = active.entries.length ? active.title : "Новый диалог";
  showThreads();
  const content = byId("messages");
  conversation.classList.toggle("is-empty", active.entries.length === 0);
  content.replaceChildren(...active.entries.map((entry, index) => renderEntry(entry, openSource, () => retry(index))));
  if (!active.entries.length) {
    content.append(byId("conversation-start").content.cloneNode(true));
  }
  draft.value = active.draft;
  sizeDraft();
  scroll.scrollTop = active.id === reviewId || active.entries.length <= 2 ? 0 : scroll.scrollHeight;
}

function send(raw) {
  const text = raw.trim();
  if (!text) return;
  const active = thread();
  const first = active.entries.length === 0;
  if (first) active.title = text.slice(0, 65);
  active.entries.push({ role: "user", text, time: now() }, { ...reply(text), time: now() });
  active.draft = "";
  persist();
  const messages = byId("messages");
  if (first) {
    conversation.classList.remove("is-empty");
    messages.replaceChildren();
    byId("title").textContent = active.title;
    showThreads();
  }
  for (const entry of active.entries.slice(-2)) messages.append(renderEntry(entry, openSource));
  draft.value = "";
  sizeDraft();
  scroll.scrollTop = scroll.scrollHeight;
  if (first) appear(messages, "none", "--dur-base");
  else appear(messages.lastElementChild, "translateY(4px)", "--dur-fast");
  draft.focus({ preventScroll: true });
  announce("Ответ: " + active.entries.at(-1).text);
}

function newThread(focus = true) {
  let empty = state.threads.find(item => !item.entries.length && !item.draft);
  if (!empty) {
    empty = { id: crypto.randomUUID(), group: "Сегодня", title: "Новый диалог", entries: [], draft: "" };
    state.threads.unshift(empty);
  }
  state.active = empty.id;
  dismissHistory();
  persist();
  render();
  appear(byId("messages"), "none", "--dur-fast");
  if (focus) (phone.matches ? byId("title") : draft).focus({ preventScroll: true });
}
byId("new").onclick = () => newThread();
draft.oninput = () => {
  thread().draft = draft.value;
  if (!thread().entries.length) showThreads();
  sizeDraft();
  persist();
};
byId("composer").onsubmit = event => { event.preventDefault(); send(draft.value); };
draft.onkeydown = event => {
  if (event.key === "Enter" && !event.shiftKey && !event.isComposing && event.keyCode !== 229) {
    event.preventDefault();
    send(draft.value);
  }
};
byId("title").tabIndex = -1;
byId("source-table").append(resultsTable());
bindSurface();
bindMessageDetails();
const initial = new URL(location.href);
if (initial.searchParams.get("start") === "new") {
  newThread(false);
  initial.searchParams.delete("start");
  history.replaceState(null, "", initial);
} else {
  const requested = initial.searchParams.get("thread");
  if (state.threads.some(item => item.id === requested)) {
    state.active = requested;
    persist();
  }
  if (requested) {
    initial.searchParams.delete("thread");
    history.replaceState(null, "", initial);
  }
  render();
}
