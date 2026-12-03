import {
  type KeyboardEvent,
  type RefObject,
  type TouchEvent,
  useLayoutEffect,
  useRef,
  type WheelEvent,
} from "react"

const STICK_DISTANCE = 48
const UP_KEYS: ReadonlySet<string> = new Set(["ArrowUp", "PageUp", "Home"])

export interface FollowBottomHandlers {
  readonly onScroll: () => void
  readonly onWheel: (event: WheelEvent) => void
  readonly onTouchStart: (event: TouchEvent) => void
  readonly onTouchMove: (event: TouchEvent) => void
  readonly onKeyDown: (event: KeyboardEvent) => void
}

function distanceToBottom(element: HTMLElement): number {
  return element.scrollHeight - element.scrollTop - element.clientHeight
}

export function useFollowBottom(
  scroller: RefObject<HTMLElement | null>,
  followKey: string,
  contentKey: string,
): FollowBottomHandlers {
  const stick = useRef(true)
  const followed = useRef(followKey)
  const placed = useRef(0)
  const measured = useRef(0)
  const touchY = useRef(0)

  useLayoutEffect(() => {
    const element = scroller.current
    if (element === null) return
    if (followed.current !== followKey) {
      followed.current = followKey
      stick.current = true
    }
    if (!stick.current || contentKey === "") return
    element.scrollTop = element.scrollHeight
    placed.current = element.scrollTop
    measured.current = element.scrollHeight
  }, [scroller, followKey, contentKey])

  const release = () => {
    stick.current = false
  }

  return {
    onScroll: () => {
      const element = scroller.current
      if (element === null) return
      const shrank = element.scrollHeight < measured.current
      const movedUp = element.scrollTop < placed.current - 1
      if (movedUp && !shrank) release()
      else if (distanceToBottom(element) < STICK_DISTANCE) stick.current = true
      placed.current = element.scrollTop
      measured.current = element.scrollHeight
    },
    onWheel: (event) => {
      if (event.deltaY < 0) release()
    },
    onTouchStart: (event) => {
      touchY.current = event.touches[0]?.clientY ?? 0
    },
    onTouchMove: (event) => {
      if ((event.touches[0]?.clientY ?? 0) > touchY.current) release()
    },
    onKeyDown: (event) => {
      if (UP_KEYS.has(event.key)) release()
    },
  }
}
