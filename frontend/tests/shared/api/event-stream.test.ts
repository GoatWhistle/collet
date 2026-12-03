import { describe, expect, it } from "vitest"
import { isApiError, parseFrame, readEventStream, type StreamEvent } from "@/shared/api"

const TERMINAL = new Set(["done", "error"])

function streamOf(chunks: readonly string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder()
  return new ReadableStream({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk))
      controller.close()
    },
  })
}

describe("parseFrame", () => {
  it("reads the event name and JSON data, ignoring comments", () => {
    expect(parseFrame(': ping\nevent: delta\ndata: {"text":"a"}')).toEqual({
      event: "delta",
      data: { text: "a" },
    })
    expect(parseFrame(": ping")).toBeNull()
  })

  it("rejects data that is not a JSON object", () => {
    expect(() => parseFrame("data: [1]")).toThrow()
  })
})

describe("readEventStream", () => {
  it("joins frames split across chunks and stops at the terminal event", async () => {
    const events: StreamEvent[] = []
    await readEventStream(
      streamOf([
        'event: delta\ndata: {"te',
        'xt":"Hi"}\n\nevent: done\r\ndata: {"text":"Hi"}\r\n\r\n',
      ]),
      TERMINAL,
      (event) => events.push(event),
    )
    expect(events.map((event) => event.event)).toEqual(["delta", "done"])
    expect(events[0]?.data.text).toBe("Hi")
  })

  it("fails as incomplete when the stream ends without a terminal event", async () => {
    const reading = readEventStream(
      streamOf(['event: delta\ndata: {"text":"a"}\n\n']),
      TERMINAL,
      () => undefined,
    )
    await expect(reading).rejects.toSatisfy((error) => isApiError(error, "stream_incomplete"))
  })
})
