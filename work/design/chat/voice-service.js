const empty = { available: false, languages: [], voices: [] };
const retryMs = 15000;
let status = null;
let checked = 0;

export function speechService() {
  if (status && checked && Date.now() - checked > retryMs) status = null;
  status ??= fetch("api/v1/speech")
    .then(response => (response.ok ? response.json() : empty))
    .catch(() => empty)
    .then(result => {
      checked = result.available && result.voices.length ? 0 : Date.now();
      return result;
    });
  return status;
}

async function failure(response) {
  try {
    return (await response.json()).code ?? "";
  } catch {
    return "";
  }
}

export async function transcribe(clip, language, signal) {
  let response;
  try {
    response = await fetch("api/v1/speech/transcriptions?language=" + encodeURIComponent(language), { method: "POST", headers: { "Content-Type": "audio/wav" }, body: clip, signal });
  } catch {
    return { problem: signal?.aborted ? "cancelled" : "unavailable" };
  }
  if (response.ok) return { text: ((await response.json()).text ?? "").trim() };
  const code = await failure(response);
  return { problem: code === "invalid_audio" || code === "audio_too_large" ? "failed" : "unavailable" };
}

export async function synthesize(text, language, signal) {
  const response = await fetch("api/v1/speech/synthesis", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text, language }), signal });
  if (!response.ok) throw new Error(await failure(response) || "synthesis_unavailable");
  return response.blob();
}
