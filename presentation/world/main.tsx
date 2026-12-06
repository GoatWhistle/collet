import { advance, createRoot, extend } from "@react-three/fiber"
import * as THREE from "three"
import { NoToneMapping, type WebGLRenderer } from "three"
import { sceneTime } from "@/components/three/materials/time"
import { Cell, PRIME, STEP } from "./cell"
import { director, isWorldState, type WorldState } from "./director"
import { view, World } from "./scene"
import { anchors } from "./ops"

interface DeckKitLike {
  readonly print: boolean
  readonly reduced: boolean
}

interface PlayDetail {
  readonly id: string
  readonly el: HTMLElement
}

extend(THREE as unknown as Parameters<typeof extend>[0])

const W = 1920
const H = 1080
const root = document.documentElement
const stage = document.querySelector(".stage")
const kit = (window as unknown as { deckKit?: DeckKitLike }).deckKit
const print = kit?.print ?? false
const lite = new URLSearchParams(window.location.search).has("lite")
const host = document.querySelector<HTMLElement>("[data-world-host]") ?? document.createElement("div")
if (!host.isConnected) {
  host.className = "world"
  host.setAttribute("aria-hidden", "true")
  stage?.prepend(host)
}

const canvas = document.createElement("canvas")
host.append(canvas)
const cell = new Cell()
let renderer: WebGLRenderer | null = null
let ready = false
let running = false
let frame = 0
let last = 0
let lastId: string | null = null
let pending: { state: WorldState | null; replay: boolean } | null = null
let resolveReady: () => void = () => {}
const whenReady = new Promise<void>((resolve) => {
  resolveReady = resolve
})

const still = () => print || (kit?.reduced ?? false)

const ratio = () => {
  if (print) return 2
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H)
  return Math.min(lite ? 0.75 : 1.5, Math.max(lite ? 0.5 : 0.75, window.devicePixelRatio * scale))
}

const render = (delta: number) => {
  view.time += delta
  sceneTime.value = view.time
  advance(view.time)
}

const loop = (now: number) => {
  if (!running) return
  const delta = last ? Math.min((now - last) / 1000, 0.05) : STEP
  last = now
  director.update(delta)
  cell.step(delta)
  render(delta)
  frame = requestAnimationFrame(loop)
}

const start = () => {
  if (running || still()) return
  running = true
  last = 0
  frame = requestAnimationFrame(loop)
}

const stop = () => {
  running = false
  cancelAnimationFrame(frame)
}

const freeze = (state: WorldState) => {
  director.enter(state, true, false)
  view.time = 40
  cell.cutting = director.now.values.cut
  cell.prime(PRIME)
  render(STEP)
  render(STEP)
}

const apply = (state: WorldState | null, replay: boolean) => {
  if (!ready) {
    pending = { state, replay }
    return
  }
  if (state === null) {
    director.leave()
    host.classList.remove("is-on")
    stop()
    return
  }
  host.classList.add("is-on")
  if (still()) {
    stop()
    freeze(state)
    return
  }
  director.enter(state, false, replay)
  start()
}

const snapshots = () => {
  const sections = [...document.querySelectorAll<HTMLElement>(".slide[data-world]")]
  for (const section of sections) {
    const state = section.dataset.world
    if (!isWorldState(state) || section.querySelector(".world-still")) continue
    freeze(state)
    const img = document.createElement("img")
    img.className = "world-still"
    img.alt = ""
    img.src = canvas.toDataURL("image/jpeg", 0.92)
    section.prepend(img)
  }
}

const onPlay = (event: Event) => {
  const detail = (event as CustomEvent<PlayDetail>).detail
  if (!detail || print) return
  const state = detail.el.dataset.world
  const replay = detail.id === lastId
  lastId = detail.id
  apply(isWorldState(state) ? state : null, replay)
}

window.addEventListener("deck:play", onPlay)
window.addEventListener("resize", () => renderer?.setPixelRatio(ratio()))

const boot = async () => {
  const fiber = createRoot(canvas)
  await fiber.configure({
    gl: { antialias: true, alpha: false, powerPreference: "high-performance", preserveDrawingBuffer: print, toneMapping: NoToneMapping },
    linear: true,
    flat: true,
    dpr: ratio(),
    size: { width: W, height: H, top: 0, left: 0 },
    camera: { fov: 30, near: 0.05, far: 120, position: [3, 2, 4] },
    frameloop: "never",
    onCreated: (state) => {
      renderer = state.gl as WebGLRenderer
    },
  })
  await new Promise<void>((resolve) => fiber.render(<World cell={cell} onReady={resolve} />))
  cell.prime(PRIME)
  director.enter("cover", true, false)
  render(STEP)
  render(STEP)
  ready = true
  if (print) snapshots()
  const next = pending
  pending = null
  if (next) apply(next.state, next.replay)
  api.ready = true
  root.dataset.world = "ready"
  resolveReady()
}

const api = {
  ready: false,
  anchors,
  whenReady,
  show: (state: string) => apply(isWorldState(state) ? state : null, false),
  get state() {
    return director.state
  },
}

;(window as unknown as { deckWorld: typeof api }).deckWorld = api
const fail = () => {
  if (api.ready) return
  api.ready = true
  root.dataset.world = "failed"
  host.classList.remove("is-on")
  resolveReady()
}

root.dataset.world = "pending"
window.setTimeout(fail, 12000)
boot().catch((error: unknown) => {
  console.error("world", error)
  fail()
})
