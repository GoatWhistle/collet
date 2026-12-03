import { describe, expect, it } from "vitest"
import { applyReplyEvent, type ChatMessage, conversationOf } from "@/entities/chat"

const reply: ChatMessage = {
  id: "r1",
  role: "assistant",
  text: "",
  createdAt: 0,
  status: "streaming",
  steps: [],
}

describe("applyReplyEvent", () => {
  it("appends deltas and lets done replace the text", () => {
    const partial = applyReplyEvent(reply, { event: "delta", data: { text: "Hel" } })
    expect(partial.text).toBe("Hel")
    const done = applyReplyEvent(partial, { event: "done", data: { text: "Hello" } })
    expect(done).toMatchObject({ text: "Hello", status: "done" })
  })

  it("tracks a step through its statuses", () => {
    const running = applyReplyEvent(reply, {
      event: "step",
      data: { id: "1", name: "search", status: "running" },
    })
    const finished = applyReplyEvent(running, {
      event: "step",
      data: { id: "1", name: "search", status: "done" },
    })
    expect(finished.steps).toEqual([{ id: "1", name: "search", status: "done" }])
  })

  it("marks the reply failed with the server code", () => {
    const failed = applyReplyEvent(reply, { event: "error", data: { code: "model_failure" } })
    expect(failed).toMatchObject({ status: "failed", error: "model_failure" })
  })
})

describe("conversationOf", () => {
  it("drops empty and failed messages before sending the history", () => {
    const question: ChatMessage = { ...reply, id: "q", role: "user", text: "Q", status: "done" }
    const failed: ChatMessage = { ...reply, id: "f", text: "x", status: "failed" }
    expect(conversationOf([question, failed, reply])).toEqual([{ role: "user", content: "Q" }])
  })
})
