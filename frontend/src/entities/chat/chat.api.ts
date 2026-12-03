import { postEventStream, type StreamEvent } from "@/shared/api"
import type { ChatMessage } from "./chat-model"
import { REPLY_TERMINAL_EVENTS } from "./reply-events"

export const CHAT_STREAM_PATH = "/api/v1/chat/stream"

export interface ReplyRequest {
  readonly messages: readonly ChatMessage[]
  readonly language: string
  readonly signal: AbortSignal
  readonly onEvent: (event: StreamEvent) => void
}

export const HISTORY_LIMIT = 50

export function conversationOf(messages: readonly ChatMessage[]) {
  return messages
    .filter((message) => message.text.trim() !== "" && message.status !== "failed")
    .slice(-HISTORY_LIMIT)
    .map((message) => ({ role: message.role, content: message.text }))
}

export function streamReply(request: ReplyRequest): Promise<void> {
  return postEventStream({
    url: CHAT_STREAM_PATH,
    body: { messages: conversationOf(request.messages), language: request.language },
    signal: request.signal,
    terminal: REPLY_TERMINAL_EVENTS,
    onEvent: request.onEvent,
  })
}
