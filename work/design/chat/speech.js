import { spoken } from "./measurements.js";
import { speechService, synthesize } from "./voice-service.js";
import { encodeWav, wavRate } from "./wav.js";

const engine = "speechSynthesis" in window && "SpeechSynthesisUtterance" in window ? window.speechSynthesis : null;
const language = "ru";
const longest = 160;

export const speechSupported = Boolean(engine) || typeof Audio === "function";

const speaker = typeof Audio === "function" ? new Audio() : null;
let serverVoice = false;
let silence = null;
export function refreshVoice() {
  return speechService().then(service => {
    serverVoice = service.voices.includes(language);
  });
}

refreshVoice();

let voices = engine?.getVoices() ?? [];
let active = null;
let beforeSpeaking = () => {};

engine?.addEventListener?.("voiceschanged", () => {
  voices = engine.getVoices();
});

function primary(tag) {
  return tag.toLowerCase().replace("_", "-").split("-")[0];
}

function pickVoice() {
  const matching = voices.filter(voice => primary(voice.lang) === language);
  return matching.find(voice => voice.localService) ?? matching[0];
}

function words(text) {
  const parts = [];
  for (const word of text.split(" ")) {
    const last = parts.at(-1);
    if (last !== undefined && last.length + word.length < longest) parts[parts.length - 1] = last + " " + word;
    else parts.push(word);
  }
  return parts;
}

function pieces(text) {
  const parts = [];
  for (const clause of text.split(/(?<=[,;:])\s+/u).flatMap(words)) {
    const last = parts.at(-1);
    if (last !== undefined && last.length + clause.length < longest) parts[parts.length - 1] = last + " " + clause;
    else parts.push(clause);
  }
  return parts;
}

function spokenUnits(bubble) {
  return [...bubble.querySelectorAll(".say")].map(node => {
    if (node.dataset.say) return { node, text: spoken(node.dataset.say) };
    const copy = node.cloneNode(true);
    for (const skip of copy.querySelectorAll(".cite, .say")) skip.remove();
    return { node, text: spoken(copy.textContent) };
  }).filter(unit => unit.text);
}

function announce(state, detail = {}) {
  window.dispatchEvent(new CustomEvent("chat:speech", { detail: { state, ...detail } }));
}

function follow(session, node) {
  if (session.scrolled) return;
  const box = node.getBoundingClientRect();
  const view = session.scroller?.getBoundingClientRect();
  if (view && (box.top < view.top || box.bottom > view.bottom)) node.scrollIntoView({ block: "nearest" });
}

function settle(session, failure) {
  if (active !== session) return;
  active = null;
  engine?.cancel();
  session.halt?.();
  session.reading?.removeAttribute("data-reading");
  session.release();
  session.onEnd(failure);
  announce("end", { failure });
}

export function onSpeechStart(callback) {
  beforeSpeaking = callback;
}

export function stopSpeech() {
  if (active) settle(active, null);
}

export function isSpeaking(owner) {
  return active?.owner === owner;
}

function prime() {
  if (!speaker?.paused) return;
  silence ??= URL.createObjectURL(encodeWav(new Float32Array(Math.round(0.1 * wavRate))));
  speaker.src = silence;
  speaker.play().then(() => speaker.pause(), () => {});
}

export function unlockSpeech() {
  if (active) return;
  if (serverVoice) prime();
  if (!engine) return;
  const silent = new SpeechSynthesisUtterance(" ");
  silent.volume = 0;
  engine.speak(silent);
}

function reading(session, node) {
  if (active !== session) return;
  session.reading?.removeAttribute("data-reading");
  session.reading = node;
  node.setAttribute("data-reading", "");
  follow(session, node);
}

function serverSpeak(session, queue) {
  const controller = new AbortController();
  let url = null;
  const release = () => {
    if (url) URL.revokeObjectURL(url);
    url = null;
  };
  session.halt = () => {
    controller.abort();
    speaker.pause();
    release();
  };
  const load = index => {
    if (!queue[index]) return null;
    const pending = synthesize(queue[index].text, language, controller.signal);
    pending.catch(() => {});
    return pending;
  };
  const play = async (index, pending) => {
    const blob = await pending;
    if (active !== session) return;
    const next = load(index + 1);
    release();
    url = URL.createObjectURL(blob);
    speaker.src = url;
    const ended = new Promise((resolve, reject) => {
      speaker.onended = resolve;
      speaker.onerror = reject;
    });
    reading(session, queue[index].node);
    await speaker.play();
    await ended;
    if (active !== session) return;
    if (next) await play(index + 1, next);
    else settle(session, null);
  };
  play(0, load(0)).catch(() => settle(session, "failed"));
}

export function speak(owner, bubble, onEnd) {
  stopSpeech();
  refreshVoice();
  const units = spokenUnits(bubble);
  const server = serverVoice && speaker;
  const problem = !units.length ? "empty" : !server && !engine ? "unavailable" : !server && !pickVoice() && voices.length ? "novoice" : null;
  if (problem) {
    announce("refused", { failure: problem });
    return problem;
  }
  const voice = pickVoice();
  beforeSpeaking();
  engine?.cancel();
  const scroller = bubble.closest(".scroll");
  const session = { owner, onEnd, reading: null, utterances: [], scroller, scrolled: false, release: () => {} };
  const interact = () => {
    session.scrolled = true;
  };
  for (const kind of ["wheel", "touchmove", "keydown"]) scroller?.addEventListener(kind, interact, { passive: true });
  session.release = () => {
    for (const kind of ["wheel", "touchmove", "keydown"]) scroller?.removeEventListener(kind, interact);
  };
  active = session;
  announce("start");
  const queue = units.flatMap(unit => pieces(unit.text).map(text => ({ node: unit.node, text })));
  if (server) {
    prime();
    serverSpeak(session, queue);
    return null;
  }
  queue.forEach((part, index) => {
    const utterance = new SpeechSynthesisUtterance(part.text);
    utterance.lang = voice?.lang ?? "ru-RU";
    if (voice) utterance.voice = voice;
    utterance.onstart = () => reading(session, part.node);
    utterance.onerror = event => settle(session, event.error === "interrupted" || event.error === "canceled" ? null : "failed");
    if (index === queue.length - 1) utterance.onend = () => settle(session, null);
    session.utterances.push(utterance);
    engine.speak(utterance);
  });
  engine.resume();
  return null;
}

window.addEventListener("pagehide", stopSpeech);
