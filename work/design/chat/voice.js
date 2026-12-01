import { createActivity, createResampler, encodeWav, levelDb, wavRate } from "./wav.js";

const quietDb = -60;
const loudDb = -18;
const tailSeconds = 1.5;
const Context = window.AudioContext ?? window.webkitAudioContext;
const worklet = `
class CaptureProcessor extends AudioWorkletProcessor {
  constructor() { super(); this.buffer = new Float32Array(1024); this.size = 0 }
  process(inputs) {
    const channel = inputs[0] && inputs[0][0]
    if (!channel) return true
    if (this.size + channel.length > this.buffer.length) { this.port.postMessage(this.buffer.slice(0, this.size)); this.size = 0 }
    this.buffer.set(channel, this.size)
    this.size += channel.length
    return true
  }
}
registerProcessor("capture-processor", CaptureProcessor)`;

export const microphoneSupported = Boolean(window.isSecureContext && navigator.mediaDevices?.getUserMedia && Context);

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

async function connect(context, source, accept) {
  try {
    const url = URL.createObjectURL(new Blob([worklet], { type: "text/javascript" }));
    try {
      await context.audioWorklet.addModule(url);
    } finally {
      URL.revokeObjectURL(url);
    }
    const node = new AudioWorkletNode(context, "capture-processor", { numberOfInputs: 1, numberOfOutputs: 0, channelCount: 1, channelCountMode: "explicit" });
    node.port.onmessage = event => accept(event.data);
    source.connect(node);
    return node;
  } catch {
    const processor = context.createScriptProcessor(4096, 1, 1);
    processor.onaudioprocess = event => accept(event.inputBuffer.getChannelData(0).slice());
    const mute = context.createGain();
    mute.gain.value = 0;
    source.connect(processor);
    processor.connect(mute);
    mute.connect(context.destination);
    return processor;
  }
}

export async function openMicrophone(onLost, { silenceSeconds = 3, onSilence = () => {} } = {}) {
  const context = new Context();
  context.resume().catch(() => {});
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
  } catch (error) {
    context.close().catch(() => {});
    throw new VoiceError(captureError(error));
  }
  const resample = createResampler(context.sampleRate);
  const activity = createActivity();
  const chunks = [];
  let length = 0;
  let loudness = 0;
  let closed = false;
  let silenced = false;
  const accept = raw => {
    if (closed) return;
    loudness = Math.min(1, Math.max(0, (levelDb(raw) - quietDb) / (loudDb - quietDb)));
    const samples = resample(raw);
    chunks.push(samples);
    length += samples.length;
    activity.push(samples);
    if (!silenced && activity.quietSeconds >= silenceSeconds) {
      silenced = true;
      onSilence();
    }
  };
  let source;
  let node;
  try {
    source = context.createMediaStreamSource(stream);
    node = await connect(context, source, accept);
    if (context.state === "suspended") await context.resume().catch(() => {});
  } catch {
    for (const track of stream.getTracks()) track.stop();
    context.close().catch(() => {});
    throw new VoiceError("failed");
  }
  for (const track of stream.getAudioTracks()) track.addEventListener("ended", () => closed || onLost());
  return {
    get heard() {
      return activity.heard;
    },
    level: () => (closed ? 0 : loudness),
    clip({ whole = false } = {}) {
      if (!activity.heard) return null;
      const end = whole ? length : Math.min(length, activity.voicedUntil + Math.round(tailSeconds * wavRate));
      const samples = new Float32Array(end);
      let offset = 0;
      for (const chunk of chunks) {
        if (offset >= end) break;
        const part = chunk.subarray(0, end - offset);
        samples.set(part, offset);
        offset += part.length;
      }
      return encodeWav(samples);
    },
    close() {
      if (closed) return;
      closed = true;
      for (const track of stream.getTracks()) track.stop();
      source.disconnect();
      node.disconnect();
      context.close().catch(() => {});
    }
  };
}
