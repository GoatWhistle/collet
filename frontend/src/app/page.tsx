"use client"

import { Floor, MACHINE_KINDS, MachineModel, SceneCanvas, useKit } from "@/components/three"

function Machines() {
  const kit = useKit()
  return (
    <group>
      {MACHINE_KINDS.map((kind, index) => (
        <group key={kind} position={[(index - 2.5) * 3, 0, 0]}>
          <MachineModel kind={kind} kit={kit} phase={index} />
        </group>
      ))}
    </group>
  )
}

export default function Page() {
  return (
    <div className="h-[80vh]">
      <SceneCanvas camera={{ position: [6, 6, 14], fov: 40 }} fallback={null}>
        <Machines />
        <Floor />
      </SceneCanvas>
    </div>
  )
}
