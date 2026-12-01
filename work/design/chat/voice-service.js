const empty = { available: false, languages: [], voices: [] };
let status = null;

export function speechService() {
  status ??= fetch("api/v1/speech")
    .then(response => (response.ok ? response.json() : empty))
    .catch(() => empty);
  return status;
}

async function failure(response) {
  try {
    return (await response.json()).code ?? "";
  } catch {
    return "";
  }
}

export async function transcribe(clip, language) {
  let response;
  try {
    response = await fetch("api/v1/speech/transcriptions?language=" + encodeURIComponent(language), { method: "POST", headers: { "Content-Type": "audio/wav" }, body: clip });
  } catch {
    return { problem: "unavailable" };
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
