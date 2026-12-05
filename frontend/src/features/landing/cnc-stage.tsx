"use client"

import { ModelImage } from "@/components/renders"
import { ContactShadow, Floor, Rig, SceneCanvas } from "@/components/three"
import { useT } from "@/lib/i18n"
import { useTheme } from "@/lib/theme"
import { CncScene } from "./cnc-scene"
import { HeroFrame } from "./hero-frame"

export function CncStage() {
  const { t } = useT()
  const { theme } = useTheme()
  return (
    <SceneCanvas
      camera={{ position: [4.18, 2.89, 5.87], fov: 30 }}
      fallback={
        <div className="absolute inset-x-6 top-[34%] bottom-6 md:top-[30%] lg:left-[12%]">
          <ModelImage name="machine-mill" label={t("home.sceneLabel")} priority />
        </div>
      }
      label={t("home.sceneLabel")}
      post
    >
      <CncScene />
      {theme === "light" && (
        <>
          <ContactShadow size={[3, 2.3]} soft={2.2} strength={0.55} y={0.003} />
          <ContactShadow size={[2.2, 1.5]} soft={0.45} strength={1.6} y={0.009} />
        </>
      )}
      <Floor size={40} cell={0.25} />
      <Rig target={[0.22, 1.22, 0]} sway={0.22} follow={0.3} />
      <HeroFrame x={0.22} y={0.03} />
    </SceneCanvas>
  )
}
