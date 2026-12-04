"use client"

import { View } from "@react-three/drei"
import { Floor, MACHINE_HEIGHT, type MachineKind, MachineModel, useKit } from "@/components/three"
import { TileCamera } from "./tile-camera"

export interface MachineTileProps {
  readonly kind: MachineKind
  readonly phase: number
  readonly hot: boolean
  readonly dim: boolean
  readonly running: boolean
}

const SCALE: Record<MachineKind, number> = {
  mill: 1,
  mill5: 1,
  lathe: 1.05,
  drill: 1.05,
  inspection: 1.1,
  transport: 1.5,
}

function Scene({ kind, phase, hot, dim, running }: MachineTileProps) {
  const kit = useKit(dim ? 0.45 : running ? 0 : 0.35, hot ? 0.7 : 0)
  const height = MACHINE_HEIGHT[kind] * SCALE[kind]
  return (
    <>
      <TileCamera distance={7.6} height={3.1} target={height * 0.46} hot={hot} />
      <group scale={SCALE[kind]}>
        <MachineModel kind={kind} kit={kit} animate={running} phase={phase} />
      </group>
      <Floor size={9} cell={0.25} pulse={hot ? 1 : 0} />
    </>
  )
}

export function MachineTile(props: MachineTileProps) {
  return (
    <View className="absolute inset-0">
      <Scene {...props} />
    </View>
  )
}
