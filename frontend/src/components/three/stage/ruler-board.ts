import { type Camera, type Object3D, Vector3 } from "three"
import { labelsOf } from "./ruler-layout"

export interface LabelSpec {
  readonly key: string
  readonly scale: string
  readonly local: readonly [number, number, number]
  readonly text: string
  readonly priority: number
  readonly signal: boolean
}

export interface ScaleLabels {
  readonly name: string
  readonly length: number
  readonly scale: number
  readonly step: number
  readonly marks: readonly number[]
  readonly zero: boolean
  readonly unit?: string
  readonly format: (value: number) => string
}

const LABEL = 0.28
const PAD = 5

type Box = readonly [number, number, number, number]

function overlaps(a: Box, b: Box): boolean {
  return a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]
}

export function scaleLabels(item: ScaleLabels): LabelSpec[] {
  const half = (item.length * item.scale) / 2
  const at = (value: number): [number, number, number] => [value * item.scale - half, 0, LABEL]
  const spec = (key: string, local: [number, number, number], text: string, priority: number) => ({
    key: `${item.name}-${key}`,
    scale: item.name,
    local,
    text,
    priority,
    signal: priority === 2,
  })
  return [
    ...labelsOf(item.length, item.step, item.marks, item.zero).map((value) =>
      spec(`${value}`, at(value), item.format(value), 1),
    ),
    ...item.marks.map((value) => spec(`mark-${value}`, at(value), item.format(value), 2)),
    ...(item.unit === undefined ? [] : [spec("unit", [half + 0.32, 0, LABEL], item.unit, 0)]),
  ]
}

export class LabelBoard {
  private specs: readonly LabelSpec[] = []
  private readonly nodes = new Map<string, HTMLElement>()
  private readonly sizes = new Map<string, readonly [number, number]>()
  private readonly probe = new Vector3()

  setSpecs(specs: readonly LabelSpec[]): void {
    this.specs = [...specs].sort((a, b) => b.priority - a.priority)
  }

  attach(key: string, node: HTMLElement): () => void {
    this.nodes.set(key, node)
    this.sizes.delete(key)
    return () => {
      if (this.nodes.get(key) === node) this.nodes.delete(key)
    }
  }

  private sizeOf(key: string, node: HTMLElement): readonly [number, number] {
    const known = this.sizes.get(key)
    if (known !== undefined) return known
    const size = [node.offsetWidth, node.offsetHeight] as const
    if (size[0] > 0) this.sizes.set(key, size)
    return size
  }

  layout(
    groups: Readonly<Record<string, Object3D>>,
    camera: Camera,
    view: { readonly width: number; readonly height: number },
    fades: ReadonlyMap<string, number>,
  ): void {
    const placed: Box[] = []
    for (const spec of this.specs) {
      const node = this.nodes.get(spec.key)
      const group = groups[spec.scale]
      if (node === undefined || group === undefined) continue
      const fade = fades.get(spec.scale) ?? 1
      const point = group.localToWorld(this.probe.set(...spec.local)).project(camera)
      const [w, h] = this.sizeOf(spec.key, node)
      const left = Math.round(((point.x + 1) / 2) * view.width - w / 2)
      const top = Math.round(((1 - point.y) / 2) * view.height - h / 2)
      const box: Box = [left - PAD, top - PAD / 2, left + w + PAD, top + h + PAD / 2]
      const shown = fade > 0.1 && point.z < 1 && placed.every((other) => !overlaps(box, other))
      if (shown) placed.push(box)
      node.style.transform = `translate(${left}px, ${top}px)`
      node.style.opacity = shown ? fade.toFixed(2) : "0"
    }
  }
}
