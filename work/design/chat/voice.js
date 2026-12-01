const floorDb = -58;
const ceilingDb = -16;
const voicedLevel = 0.3;
const Context = window.AudioContext ?? window.webkitAudioContext;

export const microphoneSupported = Boolean(navigator.mediaDevices?.getUserMedia && Context);

export class VoiceError extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}

function captureError(error) {
  if (error?.name === "NotAllowedError" || error?.name === "SecurityError") return "denied";
  if (error?.name === "NotFoundError" || error?.name === "OverconstrainedError") return "microphone";
  if (error?.name === "NotReadableError" || error?.name === "AbortError") return "busy";
  return "failed";
}

function meter(stream) {
  const context = new Context();
  try {
    const source = context.createMediaStreamSource(stream);
    const analyser = context.createAnalyser();
    analyser.fftSize = 1024;
    source.connect(analyser);
    return { context, source, analyser };
  } catch (error) {
    context.close().catch(() => {});
    throw error;
  }
}

export async function openMicrophone(onLost) {
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
  } catch (error) {
    throw new VoiceError(captureError(error));
  }
  let graph;
  try {
    graph = meter(stream);
  } catch {
    for (const track of stream.getTracks()) track.stop();
    throw new VoiceError("failed");
  }
  const { context, source, analyser } = graph;
  const samples = new Float32Array(analyser.fftSize);
  let heard = false;
  let closed = false;
  for (const track of stream.getAudioTracks()) track.addEventListener("ended", () => closed || onLost());
  return {
    get heard() {
      return heard;
    },
    level() {
      if (closed) return 0;
      analyser.getFloatTimeDomainData(samples);
      let sum = 0;
      for (const value of samples) sum += value * value;
      const rms = Math.sqrt(sum / samples.length);
      const db = rms > 0 ? 20 * Math.log10(rms) : -100;
      const level = Math.min(1, Math.max(0, (db - floorDb) / (ceilingDb - floorDb)));
      if (level >= voicedLevel) heard = true;
      return level;
    },
    close() {
      if (closed) return;
      closed = true;
      for (const track of stream.getTracks()) track.stop();
      source.disconnect();
      context.close().catch(() => {});
    }
  };
}
