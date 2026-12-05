"use client"

import { useFrame, useThree } from "@react-three/fiber"
import { useEffect, useMemo } from "react"
import { PostPipeline } from "./post-pipeline"

export function Post() {
  const gl = useThree((state) => state.gl)
  const size = useThree((state) => state.size)
  const dpr = useThree((state) => state.viewport.dpr)
  const pipeline = useMemo(
    () =>
      new PostPipeline(
        gl.extensions.has("EXT_color_buffer_float"),
        !document.documentElement.classList.contains("dark"),
      ),
    [gl],
  )
  useEffect(() => () => pipeline.dispose(), [pipeline])
  useEffect(() => {
    pipeline.resize(size.width * dpr, size.height * dpr)
  }, [pipeline, size, dpr])
  useFrame((state) => pipeline.render(state.gl, state.scene, state.camera), 1)
  return null
}
