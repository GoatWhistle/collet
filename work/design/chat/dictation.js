import { VoiceError } from "./voice.js";

const Recognition = window.SpeechRecognition ?? window.webkitSpeechRecognition;
const requested = new URL(location.href).searchParams.get("speech");
const sampleLatency = 700;
const samplePhrase = "Покажи результаты каждого запуска";
const recognitionErrors = {
  "not-allowed": "denied",
  "service-not-allowed": "unavailable",
  "language-not-supported": "unavailable",
  "audio-capture": "microphone",
  network: "unavailable",
  "no-speech": "silence"
};

export const dictationSource = requested === "sample" || !Recognition ? "sample" : "browser";

function sampleDictation() {
  let cancelled = false;
  return {
    finish(capture) {
      return new Promise((resolve, reject) => {
        setTimeout(() => {
          if (cancelled) return;
          if (capture.heard) resolve(samplePhrase);
          else reject(new VoiceError("silence"));
        }, sampleLatency);
      });
    },
    cancel() {
      cancelled = true;
    }
  };
}

function browserDictation({ onInterim, onError }) {
  const recognition = new Recognition();
  recognition.lang = document.documentElement.lang || "ru";
  recognition.continuous = true;
  recognition.interimResults = true;
  let heard = "";
  let failure = null;
  let stopping = false;
  let resolveEnd;
  const ended = new Promise(resolve => {
    resolveEnd = resolve;
  });
  recognition.onresult = event => {
    let interim = "";
    heard = "";
    for (const result of event.results) {
      if (result.isFinal) heard += result[0].transcript;
      else interim += result[0].transcript;
    }
    onInterim((heard + interim).trim());
  };
  recognition.onerror = event => {
    if (event.error === "aborted") return;
    failure = recognitionErrors[event.error] ?? "failed";
    if (!stopping && failure !== "silence") onError(failure);
  };
  recognition.onend = () => resolveEnd();
  recognition.start();
  return {
    async finish() {
      stopping = true;
      recognition.stop();
      await ended;
      if (heard.trim()) return heard.trim();
      throw new VoiceError(failure ?? "silence");
    },
    cancel() {
      stopping = true;
      recognition.abort();
    }
  };
}

export function createDictation(handlers) {
  return dictationSource === "sample" ? sampleDictation() : browserDictation(handlers);
}
