import { foldAngles, foldOffset, PIXELS_PER_MM } from "./geometry.mjs"

export function previewPoints(model, state) {
  const yaw = (state.rotation * Math.PI) / 180
  const tilt = (state.tilt * Math.PI) / 180
  const angles = foldAngles(state.fold, state.left, state.right)
  const offset = foldOffset(model, state.left)
  return model.panels.flatMap((panel) =>
    [0, panel.width].flatMap((edge) =>
      [-model.height / 2, model.height / 2].map((y) => {
        const hinge = panel.index === 0 ? panel.width : 0
        const angle = (angles[panel.index] * Math.PI) / 180
        const x = panel.x + hinge + (edge - hinge) * Math.cos(angle) + offset - model.width / 2
        const z = -(edge - hinge) * Math.sin(angle)
        const rotatedX = x * Math.cos(yaw) + z * Math.sin(yaw)
        const rotatedZ = -x * Math.sin(yaw) + z * Math.cos(yaw)
        return [
          rotatedX * PIXELS_PER_MM,
          (y * Math.cos(tilt) - rotatedZ * Math.sin(tilt)) * PIXELS_PER_MM,
          (y * Math.sin(tilt) + rotatedZ * Math.cos(tilt)) * PIXELS_PER_MM,
        ]
      }),
    ),
  )
}

export function previewScale(points, width, height, perspective) {
  const halfWidth = Math.max(1, width / 2 - 24)
  const halfHeight = Math.max(1, height / 2 - 32)
  let low = 0
  let high = Math.max(width, height) / 100
  for (let i = 0; i < 18; i++) {
    const scale = (low + high) / 2
    const fits = points.every(([x, y, z]) => {
      const depth = 1 - (z * scale) / perspective
      return (
        depth > 0 &&
        Math.abs((x * scale) / depth) <= halfWidth &&
        Math.abs((y * scale) / depth) <= halfHeight
      )
    })
    if (fits) low = scale
    else high = scale
  }
  return low
}
