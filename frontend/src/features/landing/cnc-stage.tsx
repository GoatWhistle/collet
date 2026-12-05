"use client"

import { NoWebgl } from "@/components/states/no-webgl"
import { Floor, Rig, SceneCanvas } from "@/components/three"
import { useT } from "@/lib/i18n"
import { CncScene } from "./cnc-scene"

export function CncStage() {
  const { t } = useT()
  return (
    <SceneCanvas
      camera={{ position: [2.55, 2.2, 3.45], fov: 30 }}
      fallback={<NoWebgl />}
      label={t("home.sceneLabel")}
      post
    >
      <CncScene />
      <Floor size={40} cell={0.25} pulse={0.6} />
      <Rig target={[0.22, 1.22, 0]} sway={0.22} follow={0.3} narrow={1.7} />
    </SceneCanvas>
  )
}
