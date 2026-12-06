export interface Box {
  readonly x: number
  readonly y: number
}

export interface Routed {
  readonly path: string
  readonly mid: Box
}

const CLEAR = 10

function freeX(wanted: number, origin: number, row: readonly Box[], width: number, gap: number) {
  const hit = row.find((box) => wanted > box.x - CLEAR && wanted < box.x + width + CLEAR)
  if (hit === undefined) return wanted
  const sorted = [...row].sort((a, b) => a.x - b.x)
  const slots = [(sorted[0]?.x ?? 0) - gap / 2, ...sorted.map((box) => box.x + width + gap / 2)]
  const score = (slot: number) => Math.abs(slot - wanted) + Math.abs(slot - origin) / 4
  return slots.reduce((best, slot) => (score(slot) < score(best) ? slot : best))
}

export function route(
  from: Box,
  to: Box,
  boxes: readonly Box[],
  size: { readonly width: number; readonly height: number; readonly gap: number },
): Routed {
  const start = { x: from.x + size.width / 2, y: from.y + size.height }
  const end = { x: to.x + size.width / 2, y: to.y }
  const rows = [...new Set(boxes.map((box) => box.y))]
    .filter((y) => y > from.y && y < to.y)
    .sort((a, b) => a - b)
  const points: Box[] = [start]
  for (const y of rows) {
    const share = (y + size.height / 2 - start.y) / (end.y - start.y)
    const wanted = start.x + (end.x - start.x) * share
    const x = freeX(
      wanted,
      start.x,
      boxes.filter((box) => box.y === y),
      size.width,
      size.gap,
    )
    points.push({ x, y }, { x, y: y + size.height })
  }
  points.push(end)
  let path = `M ${start.x} ${start.y}`
  for (let index = 1; index < points.length; index += 1) {
    const a = points[index - 1] as Box
    const b = points[index] as Box
    if (index % 2 === 0) {
      path += ` L ${b.x} ${b.y}`
      continue
    }
    const bend = Math.max(20, (b.y - a.y) / 2)
    path += ` C ${a.x} ${a.y + bend}, ${b.x} ${b.y - bend}, ${b.x} ${b.y}`
  }
  const next = points[1] as Box
  return { path, mid: { x: (start.x + next.x) / 2, y: (start.y + next.y) / 2 } }
}
