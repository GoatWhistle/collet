export type ChatRole = "user" | "assistant"

export type MessageStatus = "streaming" | "done" | "failed" | "stopped"

export type StepStatus = "running" | "done" | "error"

export interface ChatStep {
  readonly id: string
  readonly name: string
  readonly status: StepStatus
}

export interface ChatMessage {
  readonly id: string
  readonly role: ChatRole
  readonly text: string
  readonly createdAt: number
  readonly status: MessageStatus
  readonly steps: readonly ChatStep[]
  readonly error?: string | undefined
}

export interface ChatThread {
  readonly id: string
  readonly messages: readonly ChatMessage[]
  readonly draft: string
}

export function createMessage(role: ChatRole, text: string, status: MessageStatus): ChatMessage {
  return { id: crypto.randomUUID(), role, text, createdAt: Date.now(), status, steps: [] }
}

export function createThread(): ChatThread {
  return { id: crypto.randomUUID(), messages: [], draft: "" }
}
