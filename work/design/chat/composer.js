import { announce, byId, icon } from "./dom.js";
import { createDictation, resolveDictation } from "./dictation.js";
import { appear } from "./motion.js";
import { microphoneSupported, openMicrophone, VoiceError } from "./voice.js";
import { createWave } from "./wave.js";
import { stopSpeech, unlockSpeech } from "./speech.js";

const limitSeconds = 60;
const placeholders = { idle: "Напишите сообщение", listening: "Говорите, после паузы вопрос отправится" };
const labels = { starting: "Включаю микрофон", transcribing: "Распознаю речь" };
const problems = {
  denied: "Нет доступа к микрофону. Разрешите его в настройках сайта.",
  microphone: "Микрофон не найден. Подключите его и попробуйте снова.",
  lost: "Микрофон отключился. Подключите его и попробуйте снова.",
  busy: "Микрофон занят другим приложением. Закройте его и попробуйте снова.",
  silence: "Речь не распознана. Попробуйте ещё раз ближе к микрофону.",
  unavailable: "Распознавание речи недоступно. Напишите вопрос текстом.",
  failed: "Не удалось записать голос. Попробуйте ещё раз."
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
let quiet = false;
let spoken = false;

function sizeDraft() {
  draft.style.height = "auto";
  draft.style.height = Math.min(draft.scrollHeight, parseFloat(getComputedStyle(draft).maxHeight) || Infinity) + "px";
  byId("send").disabled = !draft.value.trim();
}

export function setDraft(text) {
  spoken = false;
  draft.value = text;
  sizeDraft();
}

function joined(base, heard) {
  const gap = !base || !heard || /\s$/.test(base) ? "" : " ";
  return (base + gap + heard).slice(0, draft.maxLength);
}

function voiceState(state) {
  const previous = form.dataset.voice;
  form.dataset.voice = state;
  const active = state !== "idle";
  strip.hidden = !active;
  draft.readOnly = active;
  draft.placeholder = placeholders[state] ?? "";
  clock.hidden = state !== "listening";
  byId("voice-label").hidden = state === "listening";
  byId("voice-label").textContent = labels[state] ?? "";
  done.setAttribute("aria-busy", String(state === "transcribing"));
  done.setAttribute("aria-disabled", String(state !== "listening"));
  if (quiet) return;
  if (previous === "idle" && active) appear(strip, "translateY(4px)", "--dur-fast");
  if (previous !== "idle" && !active) appear(form.querySelector(".tools"), "none", "--dur-fast");
}

export function showNotice(text) {
  error.replaceChildren(icon("alert"), document.createTextNode(text));
  if (error.hidden) {
    error.hidden = false;
    appear(error, "translateY(-4px)", "--dur-fast");
  }
}

function showProblem(code) {
  showNotice(problems[code] ?? problems.failed);
}

function hideProblem() {
  error.hidden = true;
}

function tick() {
  const seconds = Math.floor((performance.now() - session.startedAt) / 1000);
  clock.textContent = Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
  if (seconds >= limitSeconds) {
    announce("Запись остановлена: прошла минута");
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
  current.dictation?.cancel();
  release(current);
  setDraft(current.base);
  voiceState("idle");
  showProblem(code);
  draft.focus({ preventScroll: true });
}

async function startVoice() {
  if (session || form.dataset.voice !== "idle") return;
  hideProblem();
  stopSpeech();
  unlockSpeech();
  resolveDictation();
  const ticket = ++attempt;
  const base = draft.value;
  voiceState("starting");
  done.focus({ preventScroll: true });
  let capture;
  try {
    capture = await openMicrophone(() => interrupt("lost"), { onSilence: () => finishVoice("silence") });
  } catch (caught) {
    if (ticket !== attempt) return;
    voiceState("idle");
    showProblem(caught instanceof VoiceError ? caught.code : "failed");
    byId("voice").focus({ preventScroll: true });
    return;
  }
  if (ticket !== attempt) {
    capture.close();
    return;
  }
  const current = { capture, dictation: null, base, startedAt: performance.now() };
  session = current;
  try {
    current.dictation = createDictation({
      onInterim: heard => session === current && setDraft(joined(base, heard)),
      onError: code => session === current && interrupt(code)
    });
  } catch {
    interrupt("unavailable");
    return;
  }
  clock.textContent = "0:00";
  voiceState("listening");
  wave.start(capture.level);
  ticker = setInterval(tick, 250);
  announce("Идёт запись");
}

async function finishVoice(end = "manual") {
  const current = session;
  if (!current || form.dataset.voice !== "listening") return;
  voiceState("transcribing");
  release(current);
  try {
    const heard = await current.dictation.finish(current.capture, end);
    if (session !== current) return;
    session = null;
    voiceState("idle");
    setDraft(joined(current.base, heard));
    spoken = true;
    handlers.input(draft.value);
    draft.focus({ preventScroll: true });
    draft.setSelectionRange(draft.value.length, draft.value.length);
    if (end === "silence") return submit();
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
    current.dictation?.cancel();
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
  handlers.submit(draft.value, { voice: spoken });
}

export function bindComposer(callbacks) {
  handlers = callbacks;
  byId("voice").hidden = true;
  resolveDictation().then(source => {
    byId("voice").hidden = !microphoneSupported || !source;
  });
  document.addEventListener("visibilitychange", () => document.hidden && cancelVoice());
  window.addEventListener("pagehide", () => cancelVoice());
  const byKeyboard = action => event => {
    quiet = event.detail === 0;
    action();
  };
  const abandon = () => {
    cancelVoice(true);
    announce("Запись отменена");
  };
  byId("voice").onclick = byKeyboard(startVoice);
  done.onclick = byKeyboard(() => finishVoice());
  byId("voice-cancel").onclick = byKeyboard(abandon);
  form.onsubmit = event => {
    event.preventDefault();
    submit();
  };
  document.addEventListener("keydown", event => {
    if (event.key !== "Escape" || form.dataset.voice === "idle") return;
    event.stopImmediatePropagation();
    quiet = true;
    abandon();
  }, { capture: true });
  draft.onkeydown = event => {
    if (event.key === "Enter" && !event.shiftKey && !event.isComposing && event.keyCode !== 229) {
      event.preventDefault();
      submit();
    }
  };
  draft.oninput = () => {
    spoken = false;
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
