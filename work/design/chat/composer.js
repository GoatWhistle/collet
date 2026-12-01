import { announce, byId, icon } from "./entries.js";
import { createDictation } from "./dictation.js";
import { appear } from "./motion.js";
import { microphoneSupported, openMicrophone, VoiceError } from "./voice.js";
import { createWave } from "./wave.js";

const limitSeconds = 60;
const placeholder = { idle: "Напишите сообщение", voice: "Говорите, текст появится здесь" };
const labels = { starting: "Включаю микрофон", transcribing: "Распознаю речь" };
const problems = {
  denied: "Нет доступа к микрофону. Разрешите его в настройках сайта.",
  microphone: "Микрофон не найден. Подключите его и попробуйте снова.",
  busy: "Микрофон занят другим приложением. Закройте его и попробуйте снова.",
  silence: "Речь не распознана. Попробуйте ещё раз ближе к микрофону.",
  unavailable: "Распознавание речи недоступно. Напишите вопрос текстом.",
  failed: "Запись прервалась. Попробуйте ещё раз."
};

const form = byId("composer");
const draft = byId("draft");
const strip = byId("voice-strip");
const clock = byId("voice-clock");
const done = byId("voice-done");
const error = byId("voice-error");
const wave = createWave(byId("voice-wave"));
let handlers = { input() {}, submit() {} };
let session = null;
let attempt = 0;
let ticker = 0;

export function sizeDraft() {
  draft.style.height = "auto";
  draft.style.height = Math.min(draft.scrollHeight, parseFloat(getComputedStyle(draft).maxHeight) || Infinity) + "px";
  byId("send").disabled = !draft.value.trim();
}

export function setDraft(text) {
  draft.value = text;
  sizeDraft();
}

function joined(base, heard) {
  const head = base.trimEnd();
  if (!head || !heard) return (head + heard).slice(0, draft.maxLength);
  const tail = /[.!?…]$/.test(head) ? heard : heard.charAt(0).toLocaleLowerCase("ru") + heard.slice(1);
  return (head + " " + tail).slice(0, draft.maxLength);
}

function voiceState(state) {
  const previous = form.dataset.voice;
  form.dataset.voice = state;
  const active = state !== "idle";
  strip.hidden = !active;
  draft.readOnly = active;
  draft.placeholder = active ? placeholder.voice : placeholder.idle;
  clock.hidden = state !== "listening";
  byId("voice-label").hidden = state === "listening";
  byId("voice-label").textContent = labels[state] ?? "";
  done.setAttribute("aria-busy", String(state === "transcribing"));
  done.setAttribute("aria-disabled", String(state !== "listening"));
  if (previous === "idle" && active) appear(strip, "translateY(4px)", "--dur-fast");
  if (previous !== "idle" && !active) appear(form.querySelector(".tools"), "none", "--dur-fast");
}

function showProblem(code) {
  error.replaceChildren(icon("alert"), document.createTextNode(problems[code] ?? problems.failed));
  if (error.hidden) {
    error.hidden = false;
    appear(error, "translateY(-4px)", "--dur-fast");
  }
}

function hideProblem() {
  error.hidden = true;
}

function tick() {
  const seconds = Math.floor((performance.now() - session.startedAt) / 1000);
  clock.textContent = Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
  if (seconds >= limitSeconds) {
    announce("Запись остановлена через минуту");
    finishVoice();
  }
}

function release(current) {
  clearInterval(ticker);
  wave.stop();
  current.capture.close();
}

function interrupt(code) {
  const current = session;
  if (!current) return;
  session = null;
  current.dictation.cancel();
  release(current);
  setDraft(current.base);
  voiceState("idle");
  showProblem(code);
  draft.focus({ preventScroll: true });
}

async function startVoice() {
  if (session || form.dataset.voice !== "idle") return;
  hideProblem();
  const current = ++attempt;
  const base = draft.value;
  voiceState("starting");
  done.focus({ preventScroll: true });
  let capture;
  try {
    capture = await openMicrophone(() => interrupt("microphone"));
  } catch (caught) {
    if (current !== attempt) return;
    voiceState("idle");
    showProblem(caught instanceof VoiceError ? caught.code : "failed");
    byId("voice").focus({ preventScroll: true });
    return;
  }
  if (current !== attempt) {
    capture.close();
    return;
  }
  const dictation = createDictation({
    onInterim: heard => setDraft(joined(base, heard)),
    onError: code => interrupt(code)
  });
  session = { capture, dictation, base, startedAt: performance.now() };
  clock.textContent = "0:00";
  voiceState("listening");
  wave.start(capture.level);
  ticker = setInterval(tick, 250);
  announce("Идёт запись");
}

async function finishVoice() {
  const current = session;
  if (!current || form.dataset.voice !== "listening") return;
  voiceState("transcribing");
  release(current);
  try {
    const heard = await current.dictation.finish(current.capture);
    if (session !== current) return;
    session = null;
    voiceState("idle");
    setDraft(joined(current.base, heard));
    handlers.input(draft.value);
    draft.focus({ preventScroll: true });
    draft.setSelectionRange(draft.value.length, draft.value.length);
    announce("Текст добавлен в сообщение");
  } catch (caught) {
    if (session !== current) return;
    session = null;
    setDraft(current.base);
    voiceState("idle");
    showProblem(caught instanceof VoiceError ? caught.code : "failed");
    draft.focus({ preventScroll: true });
  }
}

export function cancelVoice(restoreFocus = false) {
  attempt += 1;
  const current = session;
  session = null;
  if (current) {
    current.dictation.cancel();
    release(current);
    setDraft(current.base);
  }
  if (form.dataset.voice !== "idle") {
    voiceState("idle");
    if (restoreFocus) byId("voice").focus({ preventScroll: true });
  }
  wave.reset();
}

function submit() {
  if (form.dataset.voice !== "idle") return;
  handlers.submit(draft.value);
}

export function bindComposer(callbacks) {
  handlers = callbacks;
  byId("voice").hidden = !microphoneSupported;
  byId("voice").onclick = startVoice;
  done.onclick = () => finishVoice();
  byId("voice-cancel").onclick = () => {
    cancelVoice(true);
    announce("Запись отменена");
  };
  form.onsubmit = event => {
    event.preventDefault();
    submit();
  };
  form.addEventListener("keydown", event => {
    if (event.key === "Escape" && form.dataset.voice !== "idle") {
      event.stopPropagation();
      cancelVoice(true);
      announce("Запись отменена");
    }
  });
  draft.onkeydown = event => {
    if (event.key === "Enter" && !event.shiftKey && !event.isComposing && event.keyCode !== 229) {
      event.preventDefault();
      submit();
    }
  };
  draft.oninput = () => {
    hideProblem();
    sizeDraft();
    handlers.input(draft.value);
  };
  let width = 0;
  new ResizeObserver(([entry]) => {
    if (entry.contentRect.width > 0 && entry.contentRect.width !== width) {
      width = entry.contentRect.width;
      sizeDraft();
    }
  }).observe(form);
}
