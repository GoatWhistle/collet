import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { createI18n, LocaleProvider } from "@/shared/i18n"
import ru from "@/shared/i18n/locales/ru/common.json"
import { Markdown } from "@/shared/ui"

const FENCE = "```"

function renderMarkdown(text: string, streaming = false) {
  return render(
    <LocaleProvider instance={createI18n("ru")}>
      <Markdown streaming={streaming}>{text}</Markdown>
    </LocaleProvider>,
  )
}

describe("Markdown", () => {
  it("renders inline and display math with KaTeX", () => {
    const { container } = renderMarkdown("Root $x^2$\n\n$$\\int_0^1 x\\,dx$$")
    expect(container.querySelectorAll(".katex").length).toBe(2)
    expect(container.querySelector(".katex-display")).not.toBeNull()
  })

  it("accepts LaTeX bracket delimiters but leaves code untouched", () => {
    const { container } = renderMarkdown(`\\[a^2\\] and \\(b\\)\n\n${FENCE}\n$$c$$\n${FENCE}`)
    expect(container.querySelector(".katex-display")).not.toBeNull()
    expect(container.querySelectorAll(".katex").length).toBe(2)
    expect(container.querySelector("pre")?.textContent).toContain("$$c$$")
  })

  it("turns a chart fence into a figure with a readable table", () => {
    const spec = {
      type: "line",
      title: "Growth",
      x: "step",
      y: ["sum"],
      data: [{ step: 1, sum: 10 }],
    }
    renderMarkdown(`${FENCE}chart\n${JSON.stringify(spec)}\n${FENCE}`)
    expect(screen.getByRole("figure", { name: "Growth" })).toBeTruthy()
    expect(screen.getByRole("table").textContent).toContain("sum")
  })

  it("shows an svg fence as an image and keeps broken svg as code", () => {
    renderMarkdown(
      `${FENCE}svg\n<svg viewBox="0 0 10 10"><title>Box</title><rect/></svg>\n${FENCE}`,
    )
    expect(screen.getByRole("img", { name: "Box" }).getAttribute("src")).toMatch(/^data:image\/svg/)
    renderMarkdown(`${FENCE}svg\n<svg><rect></svg>\n${FENCE}`)
    expect(screen.getByRole("button", { name: ru.code.copy })).toBeTruthy()
  })

  it("holds a placeholder while a chart is still streaming", () => {
    const { container } = renderMarkdown(`${FENCE}chart\n{"type":"li`, true)
    expect(container.querySelector("[data-skeleton]")).not.toBeNull()
  })

  it("renders GitHub tables inside a scroll region", () => {
    renderMarkdown("| a | b |\n|---|---|\n| 1 | 2 |")
    expect(screen.getByRole("columnheader", { name: "a" })).toBeTruthy()
  })
})
