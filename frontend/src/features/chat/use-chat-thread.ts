import { useMutation } from "@tanstack/react-query"
import { useCallback, useEffect, useRef, useState } from "react"
import {
  applyReplyEvent,
  type ChatMessage,
  type ChatThread,
  createMessage,
  createThread,
  readThread,
  streamReply,
  THREAD_STORAGE_KEY,
  writeThread,
} from "@/entities/chat"
import { isApiError } from "@/shared/api"
import { useLocale } from "@/shared/i18n"

export interface ChatThreadState {
  readonly thread: ChatThread
  readonly pending: boolean
  send(text: string): void
  stop(): void
  retry(replyId: string): void
  reset(): void
  setDraft(draft: string): void
}

interface Turn {
  readonly history: readonly ChatMessage[]
  readonly replyId: string
}

function failureCode(error: unknown): string {
  return isApiError(error) ? error.code : "network_unavailable"
}

export function useChatThread(storageKey = THREAD_STORAGE_KEY): ChatThreadState {
  const [thread, setThread] = useState<ChatThread>(() => readThread(storageKey))
  const controller = useRef<AbortController | null>(null)
  const { locale } = useLocale()

  useEffect(() => writeThread(thread, storageKey), [thread, storageKey])
  useEffect(() => () => controller.current?.abort(), [])

  const patch = useCallback((id: string, change: (message: ChatMessage) => ChatMessage) => {
    setThread((current) => ({
      ...current,
      messages: current.messages.map((message) => (message.id === id ? change(message) : message)),
    }))
  }, [])

  const mutation = useMutation({
    retry: false,
    mutationFn: async ({ history, replyId }: Turn) => {
      const abort = new AbortController()
      controller.current = abort
      try {
        await streamReply({
          messages: history,
          language: locale,
          signal: abort.signal,
          onEvent: (event) => patch(replyId, (message) => applyReplyEvent(message, event)),
        })
      } catch (error) {
        patch(replyId, (message) =>
          abort.signal.aborted
            ? { ...message, status: "stopped" }
            : { ...message, status: "failed", error: failureCode(error) },
        )
      } finally {
        if (controller.current === abort) controller.current = null
      }
    },
  })

  const start = useCallback(
    (history: readonly ChatMessage[], reply: ChatMessage) =>
      mutation.mutate({ history, replyId: reply.id }),
    [mutation],
  )

  const send = useCallback(
    (raw: string) => {
      const text = raw.trim()
      if (text === "" || controller.current !== null) return
      const question = createMessage("user", text, "done")
      const reply = createMessage("assistant", "", "streaming")
      const history = [...thread.messages, question]
      setThread((current) => ({ ...current, draft: "", messages: [...history, reply] }))
      start(history, reply)
    },
    [thread.messages, start],
  )

  const retry = useCallback(
    (replyId: string) => {
      if (controller.current !== null) return
      const index = thread.messages.findIndex((message) => message.id === replyId)
      if (index < 1) return
      const history = thread.messages.slice(0, index)
      const reply = createMessage("assistant", "", "streaming")
      setThread((current) => ({ ...current, messages: [...history, reply] }))
      start(history, reply)
    },
    [thread.messages, start],
  )

  const stop = useCallback(() => controller.current?.abort(), [])

  const reset = useCallback(() => {
    controller.current?.abort()
    setThread(createThread())
  }, [])

  const setDraft = useCallback(
    (draft: string) => setThread((current) => ({ ...current, draft })),
    [],
  )

  return { thread, pending: mutation.isPending, send, stop, retry, reset, setDraft }
}
