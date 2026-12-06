import { type GraphEdge, type GraphNode, type Link, NODE_H, NODE_W } from "./layout"

export interface RuleChip {
  readonly key: string
  readonly label: string
  readonly links: readonly Link[]
  readonly x: number
  readonly y: number
}

export const ruleKey = (link: Link) => `${link.rule.kind}:${link.rule.rule_id}`

function group(edges: readonly GraphEdge[], side: (link: Link) => string) {
  const groups = new Map<string, GraphEdge[]>()
  for (const edge of edges) {
    const key = `${side(edge.link)}|${ruleKey(edge.link)}`
    groups.set(key, [...(groups.get(key) ?? []), edge])
  }
  return groups
}

export function ruleChips(
  edges: readonly GraphEdge[],
  nodes: ReadonlyMap<string, GraphNode>,
  label: (link: Link) => string,
): RuleChip[] {
  const direct = edges.filter((edge) => edge.direct)
  const chips: RuleChip[] = []
  const placed = new Set<string>()
  const push = (key: string, items: readonly GraphEdge[], x: number, y: number) => {
    const first = items[0]
    if (first === undefined) return
    items.forEach((edge) => {
      placed.add(edge.key)
    })
    chips.push({ key, label: label(first.link), links: items.map((edge) => edge.link), x, y })
  }
  for (const [key, items] of group(direct, (link) => link.after)) {
    const target = nodes.get(items[0]?.link.after ?? "")
    if (items.length > 1 && target !== undefined)
      push(`in:${key}`, items, target.x + NODE_W / 2, target.y - 16)
  }
  const rest = direct.filter((edge) => !placed.has(edge.key))
  for (const [key, items] of group(rest, (link) => link.before)) {
    const source = nodes.get(items[0]?.link.before ?? "")
    if (items.length > 1 && source !== undefined)
      push(`out:${key}`, items, source.x + NODE_W / 2, source.y + NODE_H + 16)
  }
  for (const edge of direct.filter((item) => !placed.has(item.key)))
    push(`one:${edge.key}`, [edge], edge.mid.x, edge.mid.y)
  return chips
}
