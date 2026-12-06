import type { RunReport } from "@/lib/api"
import { route } from "./routing"

export type Step = RunReport["steps"][number]
export type Blocked = RunReport["blocked"][number]
export type Link = NonNullable<RunReport["links"]>[number]

export const NODE_W = 176
export const NODE_H = 76
const GAP_X = 24
const GAP_Y = 72
const PAD = 28

export interface GraphNode {
  readonly id: string
  readonly order: number
  readonly step: Step | undefined
  readonly blocked: Blocked | undefined
  readonly x: number
  readonly y: number
}

export interface GraphEdge {
  readonly key: string
  readonly link: Link
  readonly direct: boolean
  readonly path: string
  readonly mid: { readonly x: number; readonly y: number }
}

export interface GraphLayout {
  readonly nodes: readonly GraphNode[]
  readonly edges: readonly GraphEdge[]
  readonly width: number
  readonly height: number
}

export const linkKey = (link: Link) => `${link.before}>${link.after}`

function sources(report: RunReport) {
  const seen = new Set<string>()
  const items: { id: string; step?: Step; blocked?: Blocked }[] = []
  for (const step of report.steps)
    if (!seen.has(step.operation_id)) {
      seen.add(step.operation_id)
      items.push({ id: step.operation_id, step })
    }
  for (const blocked of report.blocked)
    if (!seen.has(blocked.operation_id)) {
      seen.add(blocked.operation_id)
      items.push({ id: blocked.operation_id, blocked })
    }
  return items
}

function reach(start: string, next: ReadonlyMap<string, readonly string[]>) {
  const found = new Set<string>()
  const stack = [...(next.get(start) ?? [])]
  while (stack.length > 0) {
    const id = stack.pop() as string
    if (found.has(id)) continue
    found.add(id)
    stack.push(...(next.get(id) ?? []))
  }
  return found
}

function layers(ids: readonly string[], links: readonly Link[]) {
  const before = new Map<string, string[]>()
  for (const link of links) before.set(link.after, [...(before.get(link.after) ?? []), link.before])
  const linked = new Set(links.flatMap((link) => [link.before, link.after]))
  const layer = new Map<string, number>()
  const visit = (id: string, path: Set<string>): number => {
    const known = layer.get(id)
    if (known !== undefined) return known
    if (path.has(id)) return 0
    path.add(id)
    const parents = before.get(id) ?? []
    const value = parents.length === 0 ? 0 : Math.max(...parents.map((p) => visit(p, path) + 1))
    path.delete(id)
    layer.set(id, value)
    return value
  }
  ids.forEach((id, index) => {
    if (linked.has(id)) {
      visit(id, new Set())
      return
    }
    layer.set(id, index === 0 ? 0 : (layer.get(ids[index - 1] ?? "") ?? 0))
  })
  return { layer, before }
}

export function buildLayout(report: RunReport): GraphLayout {
  const items = sources(report)
  const ids = items.map((item) => item.id)
  const present = new Set(ids)
  const links = (report.links ?? []).filter((l) => present.has(l.before) && present.has(l.after))
  const { layer, before } = layers(ids, links)
  const columns: string[][] = []
  const rowOf = new Map<string, number>()
  const orderOf = new Map(ids.map((id, index) => [id, index]))
  const depth = Math.max(0, ...layer.values())
  for (let level = 0; level <= depth; level += 1) {
    const mean = (id: string) => {
      const rows = (before.get(id) ?? []).map((p) => rowOf.get(p) ?? 0)
      return rows.length === 0 ? (orderOf.get(id) ?? 0) : rows.reduce((a, b) => a + b) / rows.length
    }
    const column = ids
      .filter((id) => layer.get(id) === level)
      .sort((a, b) => mean(a) - mean(b) || (orderOf.get(a) ?? 0) - (orderOf.get(b) ?? 0))
    column.forEach((id, row) => {
      rowOf.set(id, row)
    })
    columns.push(column)
  }
  const widest = Math.max(1, ...columns.map((column) => column.length))
  const width = PAD * 2 + widest * NODE_W + (widest - 1) * GAP_X
  const nodes = items.map((item, order) => {
    const level = layer.get(item.id) ?? 0
    const count = columns[level]?.length ?? 1
    const span = count * NODE_W + (count - 1) * GAP_X
    return {
      id: item.id,
      order,
      step: item.step,
      blocked: item.blocked,
      x: (width - span) / 2 + (rowOf.get(item.id) ?? 0) * (NODE_W + GAP_X),
      y: PAD + level * (NODE_H + GAP_Y),
    }
  })
  const byId = new Map(nodes.map((node) => [node.id, node]))
  const next = new Map<string, string[]>()
  for (const link of links) next.set(link.before, [...(next.get(link.before) ?? []), link.after])
  const size = { width: NODE_W, height: NODE_H, gap: GAP_X }
  const edges = links.map((link) => ({
    key: linkKey(link),
    link,
    direct: !(next.get(link.before) ?? []).some(
      (via) => via !== link.after && reach(via, next).has(link.after),
    ),
    ...route(byId.get(link.before) as GraphNode, byId.get(link.after) as GraphNode, nodes, size),
  }))
  return { nodes, edges, width, height: PAD * 2 + (depth + 1) * NODE_H + depth * GAP_Y }
}
