"use client"

import { Canvas, useFrame } from "@react-three/fiber"
import { type ReactNode, useEffect, useState } from "react"
import { NoToneMapping } from "three"
import { useTheme } from "@/lib/theme"
import { cn } from "@/lib/utils"
import { sceneTime } from "../materials/time"
import { Post } from "./post"
import { hasWebGL2 } from "./webgl"

function Clock() {
  useFrame((_, delta) => {
    sceneTime.value += Math.min(delta, 0.05)
  })
  return null
}

export interface SceneCanvasProps {
  readonly children: ReactNode
  readonly className?: string
  readonly fallback: ReactNode
  readonly camera: { readonly position: readonly [number, number, number]; readonly fov?: number }
  readonly orthographic?: boolean
  readonly zoom?: number
  readonly label?: string
  readonly onMissed?: () => void
  readonly post?: boolean
  readonly passThrough?: boolean
}

export function SceneCanvas({
  children,
  className,
  fallback,
  camera,
  orthographic = false,
  zoom = 1,
  label,
  onMissed,
  post = false,
  passThrough = false,
}: SceneCanvasProps) {
  const [ready, setReady] = useState<boolean | null>(null)
  const { theme } = useTheme()

  useEffect(() => setReady(hasWebGL2()), [])

  if (ready === false) return <>{fallback}</>
  return (
    <div
      className={cn(
        "relative size-full transition-opacity duration-500",
        ready ? "opacity-100" : "opacity-0",
      )}
      {...(label === undefined ? { "aria-hidden": true } : { role: "img", "aria-label": label })}
    >
      {ready === true && (
        <Canvas
          key={theme}
          dpr={[1, 2]}
          orthographic={orthographic}
          camera={{
            position: [...camera.position],
            fov: camera.fov ?? 35,
            zoom,
            near: 0.1,
            far: 200,
          }}
          gl={{
            antialias: true,
            alpha: true,
            powerPreference: "high-performance",
            toneMapping: NoToneMapping,
          }}
          linear
          flat
          onPointerMissed={onMissed}
          className={cn("touch-pan-y", className)}
          style={passThrough ? { pointerEvents: "none" } : undefined}
        >
          <Clock />
          {post && <Post />}
          {children}
        </Canvas>
      )}
    </div>
  )
}
