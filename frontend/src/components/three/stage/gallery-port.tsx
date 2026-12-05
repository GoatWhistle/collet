"use client"

import { View } from "@react-three/drei"
import { SceneCanvas } from "./scene-canvas"

export function GalleryPort() {
  return (
    <div className="pointer-events-none fixed inset-0 z-30">
      <SceneCanvas camera={{ position: [0, 0, 6] }} fallback={null} passThrough>
        <View.Port />
      </SceneCanvas>
    </div>
  )
}
