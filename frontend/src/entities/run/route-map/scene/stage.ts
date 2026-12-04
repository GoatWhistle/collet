import {
  Box3,
  type Object3D,
  OrthographicCamera,
  Raycaster,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three"
import { type BuiltLine, buildLine, disposeLine, type LineContent } from "./line"
import { createKit, type Level } from "./materials"
import { createPalette, refreshPalette } from "./palette"

export interface Reserve {
  readonly below: number
  readonly beside: number
}

export interface Anchor {
  readonly x: number
  readonly y: number
}

export interface Stage {
  readonly setContent: (content: LineContent) => void
  readonly resize: (width: number, height: number, reserve: Reserve) => Anchor[]
  readonly select: (index: number | null, duration: number) => void
  readonly pick: (x: number, y: number) => number | null
  readonly repaint: () => void
  readonly dispose: () => void
}

interface Tween {
  readonly level: Level
  readonly from: number
  readonly to: number
}

const PITCH = (32 * Math.PI) / 180
const UP = new Vector3(0, Math.cos(PITCH), -Math.sin(PITCH))
const BACK = new Vector3(0, Math.sin(PITCH), Math.cos(PITCH))
const DISTANCE = 80
const MARGIN = 16
const GAP = 10
const MAX_SCALE = 58
const MAX_PIXEL_RATIO = 2
const HATCH_SPACING = 6

function corners(box: Box3): Vector3[] {
  return [box.min.x, box.max.x].flatMap((x) =>
    [box.min.y, box.max.y].flatMap((y) => [box.min.z, box.max.z].map((z) => new Vector3(x, y, z))),
  )
}

function easeOut(progress: number): number {
  return 1 - (1 - progress) ** 3
}

export function createStage(canvas: HTMLCanvasElement): Stage | null {
  let renderer: WebGLRenderer
  try {
    renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true })
  } catch {
    return null
  }
  const scene = new Scene()
  const camera = new OrthographicCamera(-1, 1, 1, -1, 1, DISTANCE * 2)
  const palette = createPalette()
  const kit = createKit(palette)
  const raycaster = new Raycaster()
  let line: BuiltLine | null = null
  let vertical = false
  let tweens: Tween[] = []
  let frame = 0
  let started = 0
  let span = 0
  const view = { width: 1, height: 1 }

  const render = () => renderer.render(scene, camera)

  const tick = (now: number) => {
    const progress = span <= 1 ? 1 : Math.min(1, (now - started) / span)
    for (const tween of tweens)
      tween.level.value = tween.from + (tween.to - tween.from) * easeOut(progress)
    render()
    frame = progress < 1 ? requestAnimationFrame(tick) : 0
  }

  const animate = (targets: readonly (readonly [Level, number])[], duration: number) => {
    cancelAnimationFrame(frame)
    tweens = targets.map(([level, to]) => ({ level, from: level.value, to }))
    span = duration
    started = performance.now()
    tick(started)
  }

  const fit = (reserve: Reserve): Anchor[] => {
    if (line === null) return []
    const points = corners(new Box3().setFromObject(line.root))
    const across = points.map((point) => point.x)
    const up = points.map((point) => point.dot(UP))
    const [left, right] = [Math.min(...across), Math.max(...across)]
    const [bottom, top] = [Math.min(...up), Math.max(...up)]
    const freeWidth = view.width - reserve.beside - MARGIN * 2
    const freeHeight = view.height - reserve.below - MARGIN * 2
    const scale = Math.max(
      1,
      Math.min(freeWidth / (right - left), freeHeight / (top - bottom), MAX_SCALE),
    )
    const centerAcross = (left + right) / 2 + reserve.beside / 2 / scale
    const centerUp = (bottom + top) / 2 - reserve.below / 2 / scale
    camera.left = -view.width / 2 / scale
    camera.right = view.width / 2 / scale
    camera.top = view.height / 2 / scale
    camera.bottom = -view.height / 2 / scale
    camera.position
      .set(centerAcross, 0, 0)
      .addScaledVector(UP, centerUp)
      .addScaledVector(BACK, DISTANCE)
    camera.lookAt(camera.position.clone().sub(BACK))
    camera.updateProjectionMatrix()
    const toX = (value: number) => view.width / 2 + (value - centerAcross) * scale
    const toY = (value: number) => view.height / 2 - (value - centerUp) * scale
    return line.stations.map(({ group }) =>
      vertical
        ? { x: toX(right) + GAP, y: toY(group.position.dot(UP)) }
        : { x: toX(group.position.x), y: toY(bottom) + GAP },
    )
  }

  const stationOf = (object: Object3D | null): number | null => {
    for (let node = object; node !== null; node = node.parent) {
      const index = line?.stations.findIndex((station) => station.group === node) ?? -1
      if (index >= 0) return index
    }
    return null
  }

  return {
    setContent(content) {
      if (line !== null) {
        scene.remove(line.root)
        disposeLine(line, kit)
      }
      refreshPalette(palette, canvas.closest("div") ?? document.body)
      vertical = content.vertical
      line = buildLine(kit, content)
      scene.add(line.root)
    },
    resize(width, height, reserve) {
      const ratio = Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO)
      view.width = Math.max(1, width)
      view.height = Math.max(1, height)
      kit.hatch.value = HATCH_SPACING * ratio
      renderer.setPixelRatio(ratio)
      renderer.setSize(view.width, view.height, false)
      const anchors = fit(reserve)
      render()
      return anchors
    },
    select(index, duration) {
      if (line === null) return
      const stations = line.stations
        .filter((station) => !station.fixed)
        .map(
          (station) => [station.select, line?.stations[index ?? -1] === station ? 1 : 0] as const,
        )
      const reached = line.stations[index ?? -1]?.linked === true ? (index ?? 0) : 0
      const links = line.links.map((link, position) => [link, position < reached ? 1 : 0] as const)
      animate([...stations, ...links], duration)
    },
    pick(x, y) {
      if (line === null) return null
      const pointer = new Vector2((x / view.width) * 2 - 1, 1 - (y / view.height) * 2)
      raycaster.setFromCamera(pointer, camera)
      const [hit] = raycaster.intersectObjects(
        line.stations.map((station) => station.group),
        true,
      )
      return stationOf(hit?.object ?? null)
    },
    repaint() {
      refreshPalette(palette, canvas.closest("div") ?? document.body)
      render()
    },
    dispose() {
      cancelAnimationFrame(frame)
      if (line !== null) disposeLine(line, kit)
      for (const material of [kit.body, kit.ink, kit.faintInk]) material.dispose()
      renderer.dispose()
    },
  }
}
