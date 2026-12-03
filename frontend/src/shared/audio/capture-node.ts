const WORKLET_SOURCE = `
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
registerProcessor("capture-processor", CaptureProcessor)`

const SCRIPT_BUFFER = 4096

async function workletNode(
  context: AudioContext,
  source: MediaStreamAudioSourceNode,
  accept: (samples: Float32Array) => void,
): Promise<AudioNode> {
  const url = URL.createObjectURL(new Blob([WORKLET_SOURCE], { type: "text/javascript" }))
  try {
    await context.audioWorklet.addModule(url)
  } finally {
    URL.revokeObjectURL(url)
  }
  const node = new AudioWorkletNode(context, "capture-processor", {
    numberOfInputs: 1,
    numberOfOutputs: 0,
    channelCount: 1,
    channelCountMode: "explicit",
  })
  node.port.onmessage = (event: MessageEvent<Float32Array>) => accept(event.data)
  source.connect(node)
  return node
}

function scriptNode(
  context: AudioContext,
  source: MediaStreamAudioSourceNode,
  accept: (samples: Float32Array) => void,
): AudioNode {
  const processor = context.createScriptProcessor(SCRIPT_BUFFER, 1, 1)
  processor.onaudioprocess = (event) => accept(event.inputBuffer.getChannelData(0).slice())
  const mute = context.createGain()
  mute.gain.value = 0
  source.connect(processor)
  processor.connect(mute)
  mute.connect(context.destination)
  return processor
}

export async function connectCapture(
  context: AudioContext,
  source: MediaStreamAudioSourceNode,
  accept: (samples: Float32Array) => void,
): Promise<AudioNode> {
  try {
    return await workletNode(context, source, accept)
  } catch {
    return scriptNode(context, source, accept)
  }
}
