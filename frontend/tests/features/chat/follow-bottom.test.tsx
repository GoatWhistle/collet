import { fireEvent, render } from "@testing-library/react"
import { useRef } from "react"
import { describe, expect, it } from "vitest"
import { useFollowBottom } from "@/features/chat/transcript/use-follow-bottom"

const VIEW = 400

function Harness({ length }: { readonly length: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const follow = useFollowBottom(ref, "q1", String(length))
  return <div ref={ref} data-testid="log" {...follow} />
}

function geometry(element: HTMLElement, height: () => number) {
  Object.defineProperty(element, "scrollHeight", { configurable: true, get: height })
  Object.defineProperty(element, "clientHeight", { configurable: true, value: VIEW })
  let top = 0
  Object.defineProperty(element, "scrollTop", {
    configurable: true,
    get: () => top,
    set: (value: number) => {
      top = Math.max(0, Math.min(value, height() - VIEW))
    },
  })
}

function setup() {
  let height = 1000
  const view = render(<Harness length={1} />)
  const log = view.getByTestId("log")
  geometry(log, () => height)
  const grow = (length: number, by = 200) => {
    height += by
    view.rerender(<Harness length={length} />)
  }
  return { log, grow }
}

describe("useFollowBottom", () => {
  it("follows the growing reply while the reader stays at the bottom", () => {
    const { log, grow } = setup()
    grow(2)
    expect(log.scrollTop).toBe(800)
  })

  it("stops following after a small wheel step up and resumes at the bottom", () => {
    const { log, grow } = setup()
    grow(2)
    fireEvent.wheel(log, { deltaY: -10 })
    log.scrollTop = 790
    fireEvent.scroll(log)
    grow(3)
    expect(log.scrollTop).toBe(790)
    log.scrollTop = 1400 - VIEW
    fireEvent.scroll(log)
    grow(4)
    expect(log.scrollTop).toBe(1200)
  })

  it("stops following when the scrollbar is dragged up", () => {
    const { log, grow } = setup()
    grow(2)
    log.scrollTop = 600
    fireEvent.scroll(log)
    grow(3)
    expect(log.scrollTop).toBe(600)
  })
})

it("keeps following when the reply briefly gets shorter", () => {
  const { log, grow } = setup()
  grow(2)
  grow(3, -100)
  fireEvent.scroll(log)
  grow(4)
  expect(log.scrollTop).toBe(900)
})
