export const wavRate = 16000;

const headerBytes = 44;
const frameSeconds = 0.03;
const backgroundSeconds = 10;
const marginDb = 12;
const floorDb = -55;
const ceilingDb = -20;
const silentDb = -100;
const voicedSeconds = 0.15;
const peakDropDb = 30;

export function levelDb(frame) {
  let sum = 0;
  for (const value of frame) sum += value * value;
  const rms = Math.sqrt(sum / Math.max(1, frame.length));
  return rms > 0 ? Math.max(silentDb, 20 * Math.log10(rms)) : silentDb;
}

export function createResampler(inputRate) {
  const ratio = inputRate / wavRate;
  let carry = new Float32Array(0);
  let position = 0;
  return input => {
    if (ratio === 1) return input.slice();
    const data = new Float32Array(carry.length + input.length);
    data.set(carry);
    data.set(input, carry.length);
    const output = [];
    while (ratio < 1 && position + 1 < data.length) {
      const index = Math.floor(position);
      const weight = position - index;
      output.push((data[index] ?? 0) * (1 - weight) + (data[index + 1] ?? 0) * weight);
      position += ratio;
    }
    while (ratio >= 1 && position + ratio <= data.length) {
      const from = position;
      const to = from + ratio;
      let sum = 0;
      for (let index = Math.floor(from); index < Math.ceil(to); index += 1) sum += (data[index] ?? 0) * (Math.min(to, index + 1) - Math.max(from, index));
      output.push(sum / ratio);
      position = to;
    }
    const keep = Math.floor(position);
    carry = data.slice(keep);
    position -= keep;
    return Float32Array.from(output);
  };
}

export function createActivity() {
  const frameSize = Math.round(wavRate * frameSeconds);
  const windowFrames = Math.round(backgroundSeconds / frameSeconds);
  const neededFrames = Math.round(voicedSeconds / frameSeconds);
  let pending = new Float32Array(0);
  const levels = [];
  let frames = 0;
  let run = 0;
  let lastVoiced = -1;
  let peak = silentDb;
  function frame(level) {
    levels.push(level);
    if (levels.length > windowFrames) levels.shift();
    const sorted = [...levels].sort((left, right) => left - right);
    const background = (sorted[Math.floor(0.1 * sorted.length)] ?? silentDb) + marginDb;
    const threshold = Math.max(Math.min(Math.max(background, floorDb), ceilingDb), peak - peakDropDb);
    run = level > threshold ? run + 1 : 0;
    if (run >= neededFrames) {
      lastVoiced = frames;
      peak = Math.max(peak, level);
    }
    frames += 1;
  }
  return {
    get heard() {
      return lastVoiced >= 0;
    },
    get quietSeconds() {
      return (frames - lastVoiced - 1) * frameSeconds;
    },
    get voicedUntil() {
      return (lastVoiced + 1) * frameSize;
    },
    push(samples) {
      const data = new Float32Array(pending.length + samples.length);
      data.set(pending);
      data.set(samples, pending.length);
      let offset = 0;
      for (; offset + frameSize <= data.length; offset += frameSize) frame(levelDb(data.subarray(offset, offset + frameSize)));
      pending = data.slice(offset);
    }
  };
}

function ascii(view, offset, text) {
  for (let index = 0; index < text.length; index += 1) view.setUint8(offset + index, text.charCodeAt(index));
}

export function encodeWav(samples) {
  const dataBytes = samples.length * 2;
  const view = new DataView(new ArrayBuffer(headerBytes + dataBytes));
  ascii(view, 0, "RIFF");
  view.setUint32(4, headerBytes - 8 + dataBytes, true);
  ascii(view, 8, "WAVE");
  ascii(view, 12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, wavRate, true);
  view.setUint32(28, wavRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  ascii(view, 36, "data");
  view.setUint32(40, dataBytes, true);
  samples.forEach((sample, index) => {
    const value = Math.max(-1, Math.min(1, sample));
    view.setInt16(headerBytes + index * 2, value < 0 ? value * 0x8000 : value * 0x7fff, true);
  });
  return new Blob([view.buffer], { type: "audio/wav" });
}
