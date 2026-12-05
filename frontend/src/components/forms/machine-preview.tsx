"use client"

import { NoWebgl } from "@/components/states/no-webgl"
import { Floor, type MachineKind, MachineModel, SceneCanvas, useKit } from "@/components/three"

function Model({ kind }: { readonly kind: MachineKind }) {
  const kit = useKit(0, 0.35)
  return (
    <group position={[0, -1, 0]}>
      <MachineModel kind={kind} kit={kit} />
    </group>
  )
}

export function MachinePreview({ kind }: { readonly kind: MachineKind }) {
  return (
    <SceneCanvas camera={{ position: [4.2, 2.4, 5.2], fov: 32 }} fallback={<NoWebgl />}>
      <Model kind={kind} />
      <Floor y={-1} size={14} cell={0.25} />
    </SceneCanvas>
  )
}
