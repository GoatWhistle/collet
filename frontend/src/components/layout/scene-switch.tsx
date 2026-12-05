"use client"

import { BoxIcon, DraftingCompassIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useT } from "@/lib/i18n"
import { useSceneMode } from "@/lib/scene-mode"

export function SceneSwitch() {
  const { t } = useT()
  const { mode, setMode } = useSceneMode()
  const flat = mode === "flat"
  const label = t(flat ? "common.scene.solid" : "common.scene.flat")
  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={() => setMode(flat ? "3d" : "flat")}
      aria-label={label}
      title={label}
      aria-pressed={flat}
    >
      {flat ? <BoxIcon /> : <DraftingCompassIcon />}
    </Button>
  )
}
