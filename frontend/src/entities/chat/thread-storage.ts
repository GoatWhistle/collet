import { type ChatMessage, type ChatThread, createThread } from "./chat-model"

export const THREAD_STORAGE_KEY = "app-chat-thread-v1"
const STORED_LIMIT = 100

function isMessage(value: unknown): value is ChatMessage {
  if (value === null || typeof value !== "object") return false
  const item = value as Record<string, unknown>
  return (
    typeof item.id === "string" &&
    (item.role === "user" || item.role === "assistant") &&
    typeof item.text === "string" &&
    typeof item.createdAt === "number" &&
    typeof item.status === "string" &&
    Array.isArray(item.steps)
  )
}

function settled(message: ChatMessage): ChatMessage {
  return message.status === "streaming" ? { ...message, status: "stopped" } : message
}

export function readThread(key = THREAD_STORAGE_KEY): ChatThread {
  try {
    const raw: unknown = JSON.parse(globalThis.localStorage?.getItem(key) ?? "null")
    if (raw === null || typeof raw !== "object") return createThread()
    const stored = raw as Record<string, unknown>
    const messages = Array.isArray(stored.messages) ? stored.messages.filter(isMessage) : []
    return {
      id: typeof stored.id === "string" ? stored.id : crypto.randomUUID(),
      messages: messages.map(settled),
      draft: typeof stored.draft === "string" ? stored.draft : "",
    }
  } catch {
    return createThread()
  }
}

export function writeThread(thread: ChatThread, key = THREAD_STORAGE_KEY): void {
  try {
    const stored = { ...thread, messages: thread.messages.slice(-STORED_LIMIT) }
    globalThis.localStorage?.setItem(key, JSON.stringify(stored))
  } catch {
    return
  }
}
