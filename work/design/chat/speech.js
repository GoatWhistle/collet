import { spoken } from "./measurements.js";

const engine = "speechSynthesis" in window && "SpeechSynthesisUtterance" in window ? window.speechSynthesis : null;
const language = "ru";
const longest = 160;

export const speechSupported = Boolean(engine);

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
  engine.cancel();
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

export function unlockSpeech() {
  if (!engine || active) return;
  const silent = new SpeechSynthesisUtterance(" ");
  silent.volume = 0;
  engine.speak(silent);
}

export function speak(owner, bubble, onEnd) {
  stopSpeech();
  const units = spokenUnits(bubble);
  const problem = !engine || !units.length ? "unavailable" : !pickVoice() && voices.length ? "novoice" : null;
  if (problem) {
    announce("refused", { failure: problem });
    return problem;
  }
  const voice = pickVoice();
  beforeSpeaking();
  engine.cancel();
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
  queue.forEach((part, index) => {
    const utterance = new SpeechSynthesisUtterance(part.text);
    utterance.lang = voice?.lang ?? "ru-RU";
    if (voice) utterance.voice = voice;
    utterance.onstart = () => {
      if (active !== session) return;
      session.reading?.removeAttribute("data-reading");
      session.reading = part.node;
      part.node.setAttribute("data-reading", "");
      follow(session, part.node);
    };
    utterance.onerror = event => settle(session, event.error === "interrupted" || event.error === "canceled" ? null : "failed");
    if (index === queue.length - 1) utterance.onend = () => settle(session, null);
    session.utterances.push(utterance);
    engine.speak(utterance);
  });
  engine.resume();
  return null;
}

window.addEventListener("pagehide", stopSpeech);
