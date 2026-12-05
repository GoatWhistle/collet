import { createContext } from "react"
import { type Camera, type Object3D, Vector3 } from "three"

export interface BoardLabel {
  readonly anchor: Object3D
  readonly node: HTMLElement
  readonly priority: number
  readonly scale: string
}

type Box = readonly [number, number, number, number]

function overlaps(a: Box, b: Box): boolean {
  return a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]
}

export class LabelBoard {
  private readonly labels = new Set<BoardLabel>()
  private readonly sizes = new WeakMap<HTMLElement, readonly [number, number]>()
  private readonly probe = new Vector3()

  add(label: BoardLabel): () => void {
    this.labels.add(label)
    return () => {
      this.labels.delete(label)
    }
  }

  private sizeOf(node: HTMLElement): readonly [number, number] {
    const known = this.sizes.get(node)
    if (known !== undefined) return known
    const size = [node.offsetWidth + 10, node.offsetHeight + 4] as const
    if (node.offsetWidth > 0) this.sizes.set(node, size)
    return size
  }

  layout(camera: Camera, width: number, height: number, fades: ReadonlyMap<string, number>) {
    const placed: Box[] = []
    const sorted = [...this.labels].sort((a, b) => b.priority - a.priority)
    for (const label of sorted) {
      const fade = fades.get(label.scale) ?? 1
      const point = label.anchor.getWorldPosition(this.probe).project(camera)
      const x = ((point.x + 1) / 2) * width
      const y = ((1 - point.y) / 2) * height
      const [w, h] = this.sizeOf(label.node)
      const box: Box = [x - w / 2, y - h / 2, x + w / 2, y + h / 2]
      const shown = fade > 0.1 && point.z < 1 && placed.every((other) => !overlaps(box, other))
      if (shown) placed.push(box)
      label.node.style.opacity = shown ? fade.toFixed(2) : "0"
    }
  }
}

export const BoardContext = createContext<LabelBoard | null>(null)
