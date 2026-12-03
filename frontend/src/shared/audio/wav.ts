export const WAV_RATE = 16000

const HEADER_BYTES = 44
const SILENT_DB = -100

export function levelDb(frame: Float32Array): number {
  let sum = 0
  for (const value of frame) sum += value * value
  const rms = Math.sqrt(sum / Math.max(1, frame.length))
  return rms > 0 ? Math.max(SILENT_DB, 20 * Math.log10(rms)) : SILENT_DB
}

function joined(left: Float32Array, right: Float32Array): Float32Array {
  const data = new Float32Array(left.length + right.length)
  data.set(left)
  data.set(right, left.length)
  return data
}

function upsample(data: Float32Array, ratio: number, start: number) {
  const output: number[] = []
  let position = start
  while (position + 1 < data.length) {
    const index = Math.floor(position)
    const weight = position - index
    output.push((data[index] ?? 0) * (1 - weight) + (data[index + 1] ?? 0) * weight)
    position += ratio
  }
  return { output, position }
}

function downsample(data: Float32Array, ratio: number, start: number) {
  const output: number[] = []
  let position = start
  while (position + ratio <= data.length) {
    const to = position + ratio
    let sum = 0
    for (let index = Math.floor(position); index < Math.ceil(to); index += 1)
      sum += (data[index] ?? 0) * (Math.min(to, index + 1) - Math.max(position, index))
    output.push(sum / ratio)
    position = to
  }
  return { output, position }
}

export function createResampler(inputRate: number): (input: Float32Array) => Float32Array {
  const ratio = inputRate / WAV_RATE
  let carry = new Float32Array(0)
  let position = 0
  return (input) => {
    if (ratio === 1) return input.slice()
    const data = joined(carry, input)
    const step = ratio < 1 ? upsample(data, ratio, position) : downsample(data, ratio, position)
    const keep = Math.floor(step.position)
    carry = data.slice(keep)
    position = step.position - keep
    return Float32Array.from(step.output)
  }
}

function ascii(view: DataView, offset: number, text: string): void {
  for (let index = 0; index < text.length; index += 1)
    view.setUint8(offset + index, text.charCodeAt(index))
}

export function encodeWav(samples: Float32Array): Blob {
  const dataBytes = samples.length * 2
  const view = new DataView(new ArrayBuffer(HEADER_BYTES + dataBytes))
  ascii(view, 0, "RIFF")
  view.setUint32(4, HEADER_BYTES - 8 + dataBytes, true)
  ascii(view, 8, "WAVE")
  ascii(view, 12, "fmt ")
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, WAV_RATE, true)
  view.setUint32(28, WAV_RATE * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  ascii(view, 36, "data")
  view.setUint32(40, dataBytes, true)
  samples.forEach((sample, index) => {
    const value = Math.max(-1, Math.min(1, sample))
    view.setInt16(HEADER_BYTES + index * 2, value < 0 ? value * 0x8000 : value * 0x7fff, true)
  })
  return new Blob([view.buffer], { type: "audio/wav" })
}
