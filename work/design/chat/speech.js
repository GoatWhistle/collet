const engine = "speechSynthesis" in window && "SpeechSynthesisUtterance" in window ? window.speechSynthesis : null;
const language = "ru";
const longest = 220;

export const speechSupported = Boolean(engine);

let active = null;

function primary(tag) {
  return tag.toLowerCase().replace("_", "-").split("-")[0];
}

function pickVoice() {
  const matching = (engine?.getVoices() ?? []).filter(voice => primary(voice.lang) === language);
  return matching.find(voice => voice.localService) ?? matching[0];
}

function pieces(text) {
  const parts = [];
  for (const clause of text.split(/(?<=[,;:])\s+/u)) {
    const last = parts.at(-1);
    if (last !== undefined && last.length + clause.length < longest) parts[parts.length - 1] = last + " " + clause;
    else parts.push(clause);
  }
  return parts;
}

function spokenUnits(bubble) {
  return [...bubble.querySelectorAll(".say")].map(node => {
    const copy = node.cloneNode(true);
    for (const cite of copy.querySelectorAll(".cite")) cite.remove();
    return { node, text: copy.textContent.replace(/\s+/g, " ").trim() };
  }).filter(unit => unit.text);
}

function settle(session, failure) {
  if (active !== session) return;
  active = null;
  engine.cancel();
  session.reading?.removeAttribute("data-reading");
  session.onEnd(failure);
}

export function stopSpeech() {
  if (active) settle(active, null);
}

export function isSpeaking(owner) {
  return active?.owner === owner;
}

export function speak(owner, bubble, onEnd) {
  stopSpeech();
  const units = spokenUnits(bubble);
  if (!engine || !units.length) return "unavailable";
  const voice = pickVoice();
  if (!voice && engine.getVoices().length) return "novoice";
  const session = { owner, onEnd, reading: null };
  active = session;
  engine.cancel();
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
    };
    utterance.onerror = event => {
      if (event.error !== "interrupted" && event.error !== "canceled") settle(session, "failed");
    };
    if (index === queue.length - 1) utterance.onend = () => settle(session, null);
    engine.speak(utterance);
  });
  engine.resume();
  return null;
}

window.addEventListener("pagehide", stopSpeech);
