import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ChatPanel } from "@/features/chat"
import { createI18n, LocaleProvider } from "@/shared/i18n"
import chat from "@/shared/i18n/locales/ru/chat.json"
import errors from "@/shared/i18n/locales/ru/errors.json"

function sse(frames: readonly string[], status = 200): Response {
  return new Response(frames.join(""), {
    status,
    headers: { "Content-Type": "text/event-stream" },
  })
}

function frame(event: string, data: object): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`
}

function renderPanel() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <LocaleProvider instance={createI18n("ru")}>
        <ChatPanel />
      </LocaleProvider>
    </QueryClientProvider>,
  )
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe("ChatPanel", () => {
  it("sends the draft with Enter and streams the reply into the transcript", async () => {
    const fetchStub = vi.fn(async () =>
      sse([
        frame("start", { message_id: "m", model: "demo" }),
        frame("delta", { text: "Answer " }),
        frame("done", { text: "Answer **ready**" }),
      ]),
    )
    vi.stubGlobal("fetch", fetchStub)
    renderPanel()
    await userEvent.type(
      screen.getByRole("textbox", { name: chat.composer.label }),
      "Question{Enter}",
    )
    await waitFor(() => expect(screen.getByText("ready").tagName).toBe("STRONG"))
    expect(screen.getByText("Question")).toBeTruthy()
    const [, init] = fetchStub.mock.calls[0] as unknown as [string, RequestInit]
    const body = JSON.parse(String(init.body))
    expect(body.messages).toEqual([{ role: "user", content: "Question" }])
    expect(
      (screen.getByRole("textbox", { name: chat.composer.label }) as HTMLTextAreaElement).value,
    ).toBe("")
  })

  it("keeps a failed reply in place and answers again on retry", async () => {
    const fetchStub = vi
      .fn()
      .mockResolvedValueOnce(sse([frame("error", { code: "model_failure" })]))
      .mockResolvedValueOnce(sse([frame("done", { text: "Second answer" })]))
    vi.stubGlobal("fetch", fetchStub)
    renderPanel()
    await userEvent.type(
      screen.getByRole("textbox", { name: chat.composer.label }),
      "Question{Enter}",
    )
    await waitFor(() =>
      expect(screen.getByRole("alert").textContent).toContain(errors.api.model_failure),
    )
    await userEvent.click(screen.getByRole("button", { name: chat.message.retry }))
    await waitFor(() => expect(screen.getByText("Second answer")).toBeTruthy())
    expect(screen.queryByText(errors.api.model_failure)).toBeNull()
    expect(screen.getAllByText("Question")).toHaveLength(1)
  })

  it("does not send an empty draft and keeps Shift+Enter as a new line", async () => {
    const fetchStub = vi.fn()
    vi.stubGlobal("fetch", fetchStub)
    renderPanel()
    const field = screen.getByRole("textbox", { name: chat.composer.label })
    await userEvent.type(field, "{Enter}a{Shift>}{Enter}{/Shift}b")
    expect(fetchStub).not.toHaveBeenCalled()
    expect((field as HTMLTextAreaElement).value).toBe("a\nb")
  })
})
