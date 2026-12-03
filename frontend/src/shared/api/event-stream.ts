import { ApiError, codeOf, NETWORK_UNAVAILABLE } from "./client"

export const STREAM_INCOMPLETE = "stream_incomplete"
export const STREAM_MALFORMED = "stream_malformed"

export interface StreamEvent {
  readonly event: string
  readonly data: Readonly<Record<string, unknown>>
}

export interface StreamRequest {
  readonly url: string
  readonly body: unknown
  readonly signal: AbortSignal
  readonly terminal: ReadonlySet<string>
  readonly onEvent: (event: StreamEvent) => void
}

const FRAME_BOUNDARY = /\r?\n\r?\n/

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
}

export function parseFrame(frame: string): StreamEvent | null {
  let event = "message"
  const payload: string[] = []
  for (const line of frame.split(/\r?\n/)) {
    if (line.startsWith("event:")) event = line.slice(6).trim()
    else if (line.startsWith("data:")) payload.push(line.slice(5).replace(/^ /, ""))
  }
  if (payload.length === 0) return null
  let data: unknown
  try {
    data = JSON.parse(payload.join("\n"))
  } catch {
    throw new ApiError(200, STREAM_MALFORMED)
  }
  if (!isRecord(data)) throw new ApiError(200, STREAM_MALFORMED)
  return { event, data }
}

export function splitFrames(buffer: string): { readonly frames: string[]; readonly rest: string } {
  const frames: string[] = []
  let rest = buffer
  let boundary = FRAME_BOUNDARY.exec(rest)
  while (boundary !== null) {
    frames.push(rest.slice(0, boundary.index))
    rest = rest.slice(boundary.index + boundary[0].length)
    boundary = FRAME_BOUNDARY.exec(rest)
  }
  return { frames, rest }
}

export async function readEventStream(
  body: ReadableStream<Uint8Array>,
  terminal: ReadonlySet<string>,
  onEvent: (event: StreamEvent) => void,
): Promise<void> {
  const reader = body.getReader()
  const decoder = new TextDecoder()
  let buffer = ""
  let finished = false
  const dispatch = (frame: string) => {
    const parsed = parseFrame(frame)
    if (parsed === null) return
    if (terminal.has(parsed.event)) finished = true
    onEvent(parsed)
  }
  try {
    for (;;) {
      const { done, value } = await reader.read()
      buffer += decoder.decode(value, { stream: !done })
      const { frames, rest } = splitFrames(buffer)
      buffer = rest
      for (const frame of frames) dispatch(frame)
      if (done || finished) break
    }
    if (!finished && buffer.trim() !== "") dispatch(buffer)
  } finally {
    reader.releaseLock()
  }
  if (!finished) throw new ApiError(200, STREAM_INCOMPLETE)
}

async function errorBody(response: Response): Promise<unknown> {
  try {
    return await response.json()
  } catch {
    return null
  }
}

export async function postEventStream(request: StreamRequest): Promise<void> {
  let response: Response
  try {
    response = await fetch(request.url, {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json", Accept: "text/event-stream" },
      body: JSON.stringify(request.body),
      signal: request.signal,
    })
  } catch (error) {
    if (request.signal.aborted) throw error
    throw new ApiError(0, NETWORK_UNAVAILABLE, error)
  }
  if (!response.ok || response.body === null) {
    const body = await errorBody(response)
    throw new ApiError(response.status, codeOf(body), body)
  }
  await readEventStream(response.body, request.terminal, request.onEvent)
}
