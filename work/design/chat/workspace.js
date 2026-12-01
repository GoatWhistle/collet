import { resultsTable } from "./results.js";
import { appear } from "./motion.js";
import { announce, bindMessageDetails, button, byId, element, renderEntry } from "./entries.js";
import { loadJournal, now, reply, saveJournal } from "./journal.js";
import { reviewId } from "./review-thread.js";
import { bindSurface, dismissHistory, openSource } from "./surface.js";
import { bindComposer, cancelVoice, setDraft } from "./composer.js";
import { bindTheme } from "./theme.js";
import { placeProductMark } from "./brand.js";

const state = loadJournal();
const thread = () => state.threads.find(item => item.id === state.active);
const draft = byId("draft");
const scroll = byId("scroll");
const conversation = document.querySelector(".conversation");
const phone = matchMedia("(max-width: 47.99rem)");

function persist() {
  if (!saveJournal(state)) announce("Браузер не даёт сохранить диалог. Он останется до перезагрузки страницы.");
}

function showThreads() {
  const list = byId("threads");
  list.replaceChildren();
  const visible = state.threads.filter(item => item.entries.length || item.draft.trim() || item.id === state.active);
  for (const group of new Set(visible.map(item => item.group))) {
    list.append(element("h2", "", group));
    for (const item of visible.filter(candidate => candidate.group === group)) {
      const select = button("", "thread", () => {
        if (item.id === state.active) return dismissHistory();
        state.active = item.id;
        dismissHistory();
        persist();
        render();
        appear(byId("messages"), "none", "--dur-fast");
        byId("title").focus();
      });
      const label = item.entries.length ? item.title : item.draft.trim() || "Новый диалог";
      select.append(element("span", "", label));
      if (item.entries.length && item.draft.trim() && item.id !== state.active) select.append(element("span", "draft-note", "черновик"));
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
  appear(replacement, "translateY(6px)", "--dur-base");
  announce("Ответ получен");
}

function render() {
  cancelVoice();
  const active = thread();
  byId("title").textContent = active.entries.length ? active.title : "Новый диалог";
  byId("title").title = byId("title").textContent;
  showThreads();
  const content = byId("messages");
  conversation.classList.toggle("is-empty", active.entries.length === 0);
  content.replaceChildren(...active.entries.map((entry, index) => renderEntry(entry, openSource, () => retry(index))));
  if (!active.entries.length) content.append(byId("conversation-start").content.cloneNode(true));
  setDraft(active.draft);
  scroll.scrollTop = active.id === reviewId || active.entries.length <= 2 ? 0 : scroll.scrollHeight;
}

function send(raw) {
  const text = raw.trim();
  if (!text) return;
  const active = thread();
  const first = active.entries.length === 0;
  if (first) active.title = text.length > 60 ? text.slice(0, 60).trimEnd() + "…" : text;
  active.entries.push({ role: "user", text, time: now() }, { ...reply(text), time: now() });
  active.draft = "";
  persist();
  const messages = byId("messages");
  if (first) {
    conversation.classList.remove("is-empty");
    messages.replaceChildren();
    byId("title").textContent = active.title;
    byId("title").title = active.title;
    showThreads();
  }
  for (const entry of active.entries.slice(-2)) messages.append(renderEntry(entry, openSource, () => retry(active.entries.indexOf(entry))));
  setDraft("");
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
bindComposer({
  input(value) {
    thread().draft = value;
    if (!thread().entries.length) showThreads();
    persist();
  },
  submit: send
});
byId("title").tabIndex = -1;
byId("source-table").append(resultsTable());
bindTheme();
placeProductMark();
bindSurface({ onLeave: () => cancelVoice() });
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
