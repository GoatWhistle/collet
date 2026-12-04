import type { components } from "@/shared/api"

export type ColumnLink = components["schemas"]["ColumnLinkSchema"]

export interface LinkPath {
  readonly key: string
  readonly d: string
  readonly link: ColumnLink
}

export function columnKey(table: string, column: string): string {
  return `${table}.${column}`
}

export function linkKey(link: ColumnLink): string {
  return `${link.source_table}.${link.source_column}>${link.target_table}.${link.target_column}`
}

export function columnsOf(table: string, links: readonly ColumnLink[]): string[] {
  const columns: string[] = []
  for (const link of links) {
    if (link.source_table === table && !columns.includes(link.source_column))
      columns.push(link.source_column)
    if (link.target_table === table && !columns.includes(link.target_column))
      columns.push(link.target_column)
  }
  return columns
}

const BEND = 48

function pathBetween(from: DOMRect, to: DOMRect, origin: DOMRect): string {
  const forward = to.left >= from.right
  const backward = to.right <= from.left
  const startX = (forward ? from.right : from.left) - origin.left
  const endX = (backward ? to.right : to.left) - origin.left
  const startY = from.top + from.height / 2 - origin.top
  const endY = to.top + to.height / 2 - origin.top
  const c1 = startX + (forward ? BEND : -BEND)
  const c2 = endX + (backward ? BEND : -BEND)
  return `M ${startX} ${startY} C ${c1} ${startY}, ${c2} ${endY}, ${endX} ${endY}`
}

export function measurePaths(
  container: HTMLElement,
  cells: ReadonlyMap<string, HTMLElement>,
  links: readonly ColumnLink[],
): LinkPath[] {
  const origin = container.getBoundingClientRect()
  const paths: LinkPath[] = []
  for (const link of links) {
    const from = cells.get(columnKey(link.source_table, link.source_column))
    const to = cells.get(columnKey(link.target_table, link.target_column))
    if (from === undefined || to === undefined) continue
    paths.push({
      key: linkKey(link),
      d: pathBetween(from.getBoundingClientRect(), to.getBoundingClientRect(), origin),
      link,
    })
  }
  return paths
}
