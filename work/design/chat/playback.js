import { byId } from "./dom.js";
import { appear } from "./motion.js";
import { showNotice } from "./composer.js";
import { stopSpeech } from "./speech.js";

const problems = {
  novoice: "В системе нет русского голоса. Ответ можно прочитать или скопировать.",
  unavailable: "Озвучка сейчас недоступна. Ответ можно прочитать или скопировать.",
  empty: "В этом ответе нечего озвучить.",
  failed: "Озвучка прервалась. Попробуйте ещё раз."
};

export function bindPlayback() {
  const strip = byId("playback");
  byId("stop-playback").onclick = () => {
    stopSpeech();
    byId("draft").focus({ preventScroll: true });
  };
  window.addEventListener("chat:speech", ({ detail }) => {
    if (detail.state === "start") {
      const hidden = strip.hidden;
      strip.hidden = false;
      if (hidden) appear(strip, "translateY(4px)", "--dur-fast");
      return;
    }
    strip.hidden = true;
    if (detail.failure) showNotice(problems[detail.failure] ?? problems.failed);
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !strip.hidden) stopSpeech();
  });
}
