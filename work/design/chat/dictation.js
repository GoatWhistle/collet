import { VoiceError } from "./voice.js";
import { speechService, transcribe } from "./voice-service.js";

const Recognition = window.SpeechRecognition ?? window.webkitSpeechRecognition;
const requested = new URL(location.href).searchParams.get("speech");
const sampleLatency = 700;
const restartLimit = 30;
const samplePhrase = "Покажи результаты каждого запуска";
const recognitionErrors = {
  "not-allowed": "denied",
  "service-not-allowed": "unavailable",
  "language-not-supported": "unavailable",
  "audio-capture": "microphone",
  network: "unavailable"
};

let source = null;

export async function resolveDictation() {
  if (requested === "sample") return (source = "sample");
  const service = await speechService();
  source = service.available && service.languages.includes("ru") ? "server" : Recognition && requested !== "server" ? "browser" : null;
  return source;
}

export const dictationSource = () => source;

function serverDictation() {
  let cancelled = false;
  const controller = new AbortController();
  return {
    async finish(capture, end) {
      const clip = capture.clip({ whole: end !== "silence" });
      if (!clip) throw new VoiceError("silence");
      const result = await transcribe(clip, "ru", controller.signal);
      if (cancelled) throw new VoiceError("cancelled");
      if (result.problem) throw new VoiceError(result.problem);
      if (!result.text) throw new VoiceError("silence");
      return result.text;
    },
    cancel() {
      cancelled = true;
      controller.abort();
    }
  };
}

const together = (first, second) => [first.trim(), second.trim()].filter(Boolean).join(" ");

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
  let kept = "";
  let heard = "";
  let failure = null;
  let stopping = false;
  let running = false;
  let restarts = 0;
  let settle = () => {};

  function fail(code) {
    failure = code;
    if (!stopping) queueMicrotask(() => onError(code));
  }

  function begin() {
    try {
      recognition.start();
      running = true;
    } catch {
      fail("unavailable");
    }
  }

  recognition.onresult = event => {
    let interim = "";
    heard = "";
    for (const result of event.results) {
      if (result.isFinal) heard += result[0].transcript;
      else interim += result[0].transcript;
    }
    onInterim(together(kept, heard + interim));
  };
  recognition.onerror = event => {
    if (event.error === "aborted" || event.error === "no-speech") return;
    fail(recognitionErrors[event.error] ?? "failed");
  };
  recognition.onend = () => {
    running = false;
    kept = together(kept, heard);
    heard = "";
    if (stopping || failure) return settle();
    restarts += 1;
    if (restarts > restartLimit) return fail("unavailable");
    begin();
  };
  begin();

  return {
    async finish() {
      stopping = true;
      if (running) {
        const ended = new Promise(resolve => {
          settle = resolve;
        });
        recognition.stop();
        await ended;
      }
      if (kept) return kept;
      throw new VoiceError(failure ?? "silence");
    },
    cancel() {
      stopping = true;
      if (running) recognition.abort();
    }
  };
}

export function createDictation(handlers) {
  if (source === "server") return serverDictation();
  return source === "sample" ? sampleDictation() : browserDictation(handlers);
}
