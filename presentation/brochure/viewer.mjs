import {
  geometry,
  foldAngles,
  foldOffset,
  printSize,
  FOLDS,
  PAPERS,
  PROFILES,
  PIXELS_PER_MM,
} from "./geometry.mjs"
import { renderViewer, renderPrint } from "./viewer-render.mjs"
import { icon } from "./icons.mjs"
import { escapeHtml } from "./markup.mjs"
import { previewPoints, previewScale } from "./preview-fit.mjs"

const data = window.BROCHURE_DATA
const params = new URLSearchParams(location.search)
const member = (value, allowed, fallback) => (allowed.includes(value) ? value : fallback)
const numeric = (key, fallback, min, max) => {
  const value = params.has(key) ? Number(params.get(key)) : fallback
  return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback
}
const state = {
  fold: member(params.get("fold"), FOLDS, data.config.defaultFold),
  paper: member(params.get("paper"), Object.keys(PAPERS), data.config.defaultPaper),
  profile: member(params.get("profile"), PROFILES, "office"),
  view: member(params.get("view"), ["threeD", "outside", "inside"], "threeD"),
  left: numeric("open", 32, 0, 100),
  right: numeric("open", 32, 0, 100),
  rotation: numeric("rotation", -12, -180, 180),
  tilt: numeric("tilt", -9, -60, 60),
  proof: params.get("proof") === "1",
}
const root = document.getElementById("app")
let resizeObserver
let drag
let elements
let currentModel
let viewFrame = 0
let viewport = { width: 1, height: 1, perspective: 2200 }
const wrapRotation = (value) => ((Math.round(value) + 540) % 360) - 180

function fit() {
  viewport = {
    width: elements.stage.clientWidth,
    height: elements.stage.clientHeight,
    perspective: parseFloat(getComputedStyle(elements.stage).perspective),
  }
  const scale = Math.min(
    (viewport.width - 48) / (currentModel.width * PIXELS_PER_MM),
    (viewport.height - 64) / (currentModel.height * PIXELS_PER_MM),
  )
  if (elements.flat) elements.flat.style.transform = `translate(-50%, -50%) scale(${scale})`
  updateView()
}

function updateView() {
  viewFrame = 0
  if (elements.world) {
    const fitted = previewScale(
      previewPoints(currentModel, state),
      viewport.width,
      viewport.height,
      viewport.perspective,
    )
    elements.world.style.transform = `translate(-50%, -50%) scale(${fitted}) rotateX(${state.tilt}deg) rotateY(${state.rotation}deg)`
  }
}

function scheduleView() {
  if (!viewFrame) viewFrame = requestAnimationFrame(updateView)
}

function syncFold() {
  const angles = foldAngles(state.fold, state.left, state.right)
  elements.leaves.forEach((leaf, index) => {
    const depth =
      index === 0
        ? (1 - state.left / 100) * 0.35
        : index === 2
          ? (1 - state.right / 100) * (state.fold === "z" ? -0.35 : 0.35)
          : 0
    leaf.style.transform = `translateZ(${depth}mm) rotateY(${angles[index]}deg)`
  })
  const offset = foldOffset(currentModel, state.left)
  if (elements.book) elements.book.style.transform = `translateX(${offset}mm)`
  const toggle = elements.toggle
  toggle.innerHTML = `${icon("unfold")}${escapeHtml(data.locales.ru.ui[state.left < 50 ? "open" : "close"])}`
  toggle.setAttribute("aria-expanded", String(state.left >= 50))
  updateView()
}

function printPages() {
  document.querySelector(".print-pages").innerHTML = renderPrint(
    currentModel,
    state,
    data,
    data.locales.ru,
  )
}

function saveLocation() {
  const url = new URL(location.href)
  for (const key of ["fold", "paper", "profile", "view"]) url.searchParams.set(key, state[key])
  url.searchParams.set("proof", state.proof ? "1" : "0")
  try {
    history.replaceState(null, "", url)
  } catch {}
}

function render() {
  const focused = root.contains(document.activeElement)
    ? document.activeElement.closest("button")
    : null
  const focusKey = ["fold", "view", "action"].find((key) => focused?.dataset[key])
  cancelAnimationFrame(viewFrame)
  viewFrame = 0
  drag = null
  resizeObserver?.disconnect()
  currentModel = geometry(state.fold, state.paper, data.config.gateInsetMm)
  root.innerHTML = renderViewer(state, data, currentModel)
  const size = printSize(state.paper, state.profile)
  document.getElementById("page-size").textContent =
    `@page { size: ${size.width}mm ${size.height}mm; margin: 0; }`
  elements = {
    stage: document.getElementById("stage"),
    world: root.querySelector(".world"),
    flat: root.querySelector(".flat-holder"),
    book: root.querySelector(".book"),
    leaves: root.querySelectorAll("[data-leaf]"),
    toggle: root.querySelector('[data-action="toggle"]'),
  }
  document.documentElement.lang = "ru"
  document.title = `${data.locales.ru.ui.title} | ${data.config.teamName}`
  resizeObserver = new ResizeObserver(fit)
  resizeObserver.observe(elements.stage)
  fit()
  syncFold()
  saveLocation()
  window.BROCHURE_STATE = state
  document.documentElement.classList.add("is-ready")
  if (focusKey)
    root
      .querySelector(`button[data-${focusKey}="${focused.dataset[focusKey]}"]`)
      ?.focus({ preventScroll: true })
}

root.addEventListener("click", (event) => {
  const button = event.target.closest("button")
  if (!button) return
  document.getElementById("stage").classList.toggle("keyboard", event.detail === 0)
  if (button.dataset.fold) {
    state.fold = button.dataset.fold
    render()
    return
  }
  if (button.dataset.view) {
    state.view = button.dataset.view
    render()
    return
  }
  switch (button.dataset.action) {
    case "toggle":
      state.left = state.left < 50 ? 100 : 0
      state.right = state.left
      if (state.view !== "threeD") {
        state.view = "threeD"
        render()
      } else syncFold()
      break
    case "turn":
      if (state.view !== "threeD") {
        state.view = state.view === "outside" ? "inside" : "outside"
        render()
      } else {
        state.rotation = wrapRotation(state.rotation + 180)
        updateView()
      }
      break
    case "print":
      printPages()
      window.print()
      break
  }
})

root.addEventListener("pointerdown", (event) => {
  const stage = event.target.closest("#stage")
  if (!stage || state.view !== "threeD" || event.target.closest("a")) return
  drag = { x: event.clientX, y: event.clientY, rotation: state.rotation, tilt: state.tilt }
  stage.setPointerCapture(event.pointerId)
  stage.classList.add("is-dragging")
  stage.classList.remove("keyboard")
})
root.addEventListener("pointermove", (event) => {
  if (!drag) return
  const dx = event.clientX - drag.x
  const dy = event.clientY - drag.y
  state.rotation = wrapRotation(drag.rotation + dx * 0.35)
  state.tilt = Math.min(60, Math.max(-60, Math.round(drag.tilt - dy * 0.25)))
  scheduleView()
})
const release = () => {
  drag = null
  elements.stage.classList.remove("is-dragging")
}
root.addEventListener("pointerup", release)
root.addEventListener("pointercancel", release)
root.addEventListener("keydown", (event) => {
  if (event.target.id !== "stage") return
  if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " "].includes(event.key)) return
  event.preventDefault()
  document.getElementById("stage").classList.add("keyboard")
  if (event.key === " ") {
    state.left = state.left < 50 ? 100 : 0
    state.right = state.left
    syncFold()
  } else if (event.key === "ArrowLeft" || event.key === "ArrowRight")
    state.rotation = wrapRotation(state.rotation + (event.key === "ArrowLeft" ? -15 : 15))
  else state.tilt = Math.min(60, Math.max(-60, state.tilt + (event.key === "ArrowUp" ? 10 : -10)))
  updateView()
})
window.addEventListener("beforeprint", printPages)
render()
