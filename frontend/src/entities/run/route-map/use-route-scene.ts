import { type RefObject, useEffect, useLayoutEffect, useRef, useState } from "react"
import { motionMs } from "@/shared/motion"
import { useTheme } from "@/shared/theme"
import type { LineContent } from "./scene/line"
import { createStage, type Stage } from "./scene/stage"

export interface RouteSceneRefs {
  readonly frame: RefObject<HTMLDivElement | null>
  readonly canvas: RefObject<HTMLCanvasElement | null>
  readonly labels: RefObject<HTMLOListElement | null>
}

export interface RouteScene extends RouteSceneRefs {
  readonly failed: boolean
  readonly ready: boolean
}

const LABEL_GAP = 8

function place(stage: Stage, refs: RouteSceneRefs, vertical: boolean): void {
  const frame = refs.frame.current
  const list = refs.labels.current
  if (frame === null || list === null) return
  const items = [...list.children].filter(
    (item): item is HTMLElement => item instanceof HTMLElement,
  )
  const measure = () =>
    stage.resize(frame.clientWidth, frame.clientHeight, {
      below: vertical ? 0 : Math.max(0, ...items.map((item) => item.offsetHeight)),
      beside: vertical ? Math.max(0, ...items.map((item) => item.offsetWidth)) : 0,
    })
  let anchors = measure()
  const [first, second] = anchors
  if (!vertical && first !== undefined && second !== undefined) {
    list.style.setProperty("--label-span", `${Math.floor(second.x - first.x - LABEL_GAP)}px`)
    anchors = measure()
  }
  items.forEach((item, index) => {
    const anchor = anchors[index]
    if (anchor === undefined) return
    item.style.setProperty("--anchor-x", `${Math.round(anchor.x)}px`)
    item.style.setProperty("--anchor-y", `${Math.round(anchor.y)}px`)
  })
}

export function useRouteScene(
  content: LineContent,
  selected: number | null,
  onPick: (index: number) => void,
): RouteScene {
  const frame = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const labels = useRef<HTMLOListElement>(null)
  const stage = useRef<Stage | null>(null)
  const settled = useRef(false)
  const picked = useRef(onPick)
  const chosen = useRef(selected)
  picked.current = onPick
  chosen.current = selected
  const [failed, setFailed] = useState(false)
  const [ready, setReady] = useState(false)
  const { theme } = useTheme()
  const refs = useRef<RouteSceneRefs>({ frame, canvas, labels }).current

  useLayoutEffect(() => {
    if (canvas.current === null) return
    const created = createStage(canvas.current)
    stage.current = created
    setFailed(created === null)
    const element = canvas.current
    const click = (event: MouseEvent) => {
      const bounds = element.getBoundingClientRect()
      const index = created?.pick(event.clientX - bounds.left, event.clientY - bounds.top) ?? null
      if (index !== null) picked.current(index)
    }
    element.addEventListener("click", click)
    return () => {
      element.removeEventListener("click", click)
      created?.dispose()
      stage.current = null
      settled.current = false
    }
  }, [])

  useLayoutEffect(() => {
    const current = stage.current
    const element = refs.frame.current
    if (current === null || element === null) return
    current.setContent(content)
    place(current, refs, content.vertical)
    current.select(chosen.current, 0)
    setReady(true)
    const observer = new ResizeObserver(() => place(current, refs, content.vertical))
    observer.observe(element)
    return () => observer.disconnect()
  }, [content, refs])

  useEffect(() => {
    stage.current?.select(selected, settled.current ? motionMs("--dur-panel") : 0)
    settled.current = true
  }, [selected])

  useEffect(() => {
    if (theme.length > 0) stage.current?.repaint()
  }, [theme])

  return { ...refs, failed, ready }
}
