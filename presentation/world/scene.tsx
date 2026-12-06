import { useFrame, useThree } from "@react-three/fiber"
import { useEffect, useMemo, useRef } from "react"
import type { Mesh, PerspectiveCamera } from "three"
import { scenePalette } from "@/components/three/materials/palette"
import { Floor } from "@/components/three/stage/floor"
import { useKit } from "@/components/three/stage/use-kit"
import { BlurPipeline } from "./blur"
import type { Cell } from "./cell"
import { Conveyor } from "./conveyor"
import { director } from "./director"
import { Machine } from "./machine"
import { Drill } from "./drill"
import { OpsPart } from "./ops"
import { SHOWCASE_LAYER, Showcase } from "./showcase"

export const view = { still: false, time: 0 }

function CameraRig() {
  const camera = useThree((state) => state.camera) as PerspectiveCamera
  useFrame(() => {
    const n = director.now
    const v = n.values
    const sway = view.still ? 0 : director.drift
    const t = director.elapsed
    const theta = v.theta + Math.sin(t * 0.21) * sway
    const phi = v.phi + Math.sin(t * 0.17 + 1.3) * sway * 0.35
    const radius = v.radius * (1 + Math.sin(t * 0.13 + 0.4) * sway * 0.2)
    camera.position.set(
      n.target[0] + radius * Math.cos(phi) * Math.sin(theta),
      n.target[1] + radius * Math.sin(phi),
      n.target[2] + radius * Math.cos(phi) * Math.cos(theta),
    )
    camera.lookAt(n.target[0], n.target[1], n.target[2])
    camera.fov = v.fov
    camera.filmOffset = v.shift
    camera.updateProjectionMatrix()
  })
  return null
}

function Pipeline() {
  const gl = useThree((state) => state.gl)
  const pipeline = useMemo(() => new BlurPipeline(), [])
  useEffect(() => {
    const background = scenePalette().background.clone().convertLinearToSRGB()
    gl.setClearColor(background, 1)
    pipeline.veil(background)
    return () => pipeline.dispose()
  }, [gl, pipeline])
  useFrame(({ scene, camera }) => {
    const amount = director.now.values.blur
    const focus = director.now.values.dof
    gl.setRenderTarget(null)
    if (amount < 0.003 && focus < 0.003) {
      camera.layers.enableAll()
      gl.clear()
      gl.render(scene, camera)
      return
    }
    const width = gl.domElement.width
    const height = gl.domElement.height
    pipeline.resize(width, height)
    camera.layers.set(0)
    pipeline.render(gl, scene, camera, amount, 1.25, focus, director.now.values.radius, 1.2, 0.32 + 0.68 * director.now.values.veil)
    gl.autoClear = false
    gl.setRenderTarget(null)
    gl.clearDepth()
    camera.layers.set(SHOWCASE_LAYER)
    gl.render(scene, camera)
    gl.autoClear = true
    camera.layers.enableAll()
  }, 1)
  return null
}

export function World({ cell, onReady }: { readonly cell: Cell; readonly onReady: () => void }) {
  const kit = useKit(0, 0)
  const stockRef = useRef<Mesh>(null)
  useEffect(() => onReady(), [onReady])
  return (
    <>
      <CameraRig />
      <Floor size={40} cell={0.25} pulse={0.6} />
      <Machine kit={kit} cell={cell} stockRef={stockRef} />
      <Conveyor kit={kit} />
      <Showcase kit={kit} stockRef={stockRef} />
      <OpsPart kit={kit} />
      <Drill kit={kit} />
      <Pipeline />
    </>
  )
}
