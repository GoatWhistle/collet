import type { StreamEvent } from "@/shared/api"
import type { ChatMessage, ChatStep, StepStatus } from "./chat-model"

export const REPLY_TERMINAL_EVENTS: ReadonlySet<string> = new Set(["done", "error"])

const STEP_STATUSES: ReadonlySet<string> = new Set(["running", "done", "error"])

function text(value: unknown): string {
  return typeof value === "string" ? value : ""
}

function upsertStep(steps: readonly ChatStep[], data: StreamEvent["data"]): readonly ChatStep[] {
  const id = text(data.id)
  const status = text(data.status)
  if (id === "" || !STEP_STATUSES.has(status)) return steps
  const step: ChatStep = { id, name: text(data.name), status: status as StepStatus }
  const exists = steps.some((item) => item.id === id)
  return exists ? steps.map((item) => (item.id === id ? step : item)) : [...steps, step]
}

export function applyReplyEvent(message: ChatMessage, { event, data }: StreamEvent): ChatMessage {
  switch (event) {
    case "delta":
      return { ...message, text: message.text + text(data.delta ?? data.text) }
    case "step":
      return { ...message, steps: upsertStep(message.steps, data) }
    case "done":
      return { ...message, text: text(data.text) || message.text, status: "done" }
    case "error":
      return { ...message, status: "failed", error: text(data.code) || "model_failure" }
    default:
      return message
  }
}
