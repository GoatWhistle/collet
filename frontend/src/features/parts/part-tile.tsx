"use client"

import { View } from "@react-three/drei"
import { Floor, type PartGeometry, PartModel } from "@/components/three"
import { TileCamera } from "./tile-camera"
import { Turntable } from "./turntable"
import { usePartKit } from "./use-part-kit"

export interface PartTileProps {
  readonly geometry: PartGeometry
  readonly hot: boolean
  readonly dim: boolean
  readonly delay: number
  readonly floor?: boolean
}

function Scene({ geometry, hot, dim, delay, floor = true }: PartTileProps) {
  const kit = usePartKit(dim ? 0.45 : 0, hot ? 0.55 : 0)
  return (
    <>
      <TileCamera distance={4.4} height={2.3} target={0.15} hot={hot} angle={0.4} />
      <Turntable speed={hot ? 0.9 : 0.22} delay={delay}>
        <PartModel geometry={geometry} kit={kit} size={2.3} />
      </Turntable>
      {floor && <Floor size={8} cell={0.2} />}
    </>
  )
}

export function PartTile(props: PartTileProps) {
  return (
    <View className="absolute inset-0">
      <Scene {...props} />
    </View>
  )
}
