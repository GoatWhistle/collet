"use client"

import { AnimatePresence, motion } from "motion/react"
import { useEffect, useMemo, useRef, useState } from "react"
import { type CatalogMachine, type RunReport, useCatalog } from "@/lib/api"
import { useT } from "@/lib/i18n"
import { EASE_OUT } from "../motion"
import { GraphCanvas } from "./graph-canvas"
import { buildLayout, type GraphLayout, linkKey, NODE_W } from "./layout"
import { LinkDetail } from "./link-detail"
import { NodeDetail } from "./node-detail"
import type { Selection } from "./selection"

function Legend() {
  const { t } = useT()
  return (
    <p className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-muted-foreground">
      {(["requires", "order"] as const).map((kind) => (
        <span key={kind} className="inline-flex items-center gap-2">
          <svg aria-hidden="true" width="28" height="6" className="overflow-visible">
            <line
              x1="0"
              y1="3"
              x2="28"
              y2="3"
              strokeWidth="1.5"
              strokeDasharray={kind === "order" ? "5 4" : undefined}
              className="stroke-line-loud"
            />
          </svg>
          {t(`graph.legend.${kind}`)}
        </span>
      ))}
    </p>
  )
}

function initialSelection(layout: GraphLayout, wanted: string | null): Selection {
  if (wanted === null) return null
  if (layout.nodes.some((node) => node.id === wanted)) return { kind: "node", id: wanted }
  const links = layout.edges
    .filter((edge) => edge.direct && edge.link.rule.rule_id === wanted)
    .map((edge) => edge.link)
  return links.length === 0 ? null : { kind: "links", links }
}

export interface OperationGraphProps {
  readonly report: RunReport
  readonly initialNode?: string | null
}

function selectionKey(selection: Selection) {
  if (selection === null) return "none"
  return selection.kind === "node" ? selection.id : selection.links.map(linkKey).join(",")
}

export function OperationGraph({ report, initialNode = null }: OperationGraphProps) {
  const { t } = useT()
  const catalog = useCatalog()
  const machines: readonly CatalogMachine[] = catalog.data?.machines ?? []
  const layout = useMemo(() => buildLayout(report), [report])
  const nodes = useMemo(() => new Map(layout.nodes.map((node) => [node.id, node])), [layout])
  const [selection, setSelection] = useState<Selection>(() => initialSelection(layout, initialNode))
  const detail = useRef<HTMLDivElement>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const startNode = initialNode === null ? undefined : nodes.get(initialNode)
  useEffect(() => {
    const element = scroller.current
    if (element === null) return
    const target = startNode === undefined ? element.scrollWidth / 2 : startNode.x + NODE_W / 2 + 16
    element.scrollLeft = Math.max(0, target - element.clientWidth / 2)
  }, [startNode])
  const select = (next: Selection) => {
    setSelection(next)
    if (window.matchMedia("(max-width: 1023px)").matches)
      requestAnimationFrame(() => detail.current?.scrollIntoView({ block: "start" }))
  }
  const links = layout.edges.map((edge) => edge.link)
  const node = selection?.kind === "node" ? nodes.get(selection.id) : undefined
  const body =
    node !== undefined ? (
      <NodeDetail
        report={report}
        node={node}
        links={links}
        nodes={nodes}
        machines={machines}
        onLinks={(items) => select({ kind: "links", links: items })}
      />
    ) : selection?.kind === "links" ? (
      <LinkDetail
        links={selection.links}
        nodes={nodes}
        onNode={(id) => select({ kind: "node", id })}
      />
    ) : (
      <p className="text-sm text-muted-foreground">{t("graph.hint")}</p>
    )
  return (
    <div className="flex flex-col lg:grid lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_26rem]">
      <div className="flex min-w-0 flex-col gap-3 pt-4 lg:min-h-0 lg:overflow-hidden">
        <div className="grid gap-2 px-4 sm:px-6">
          <Legend />
          {links.length === 0 && <p className="text-sm text-warning">{t("graph.empty")}</p>}
        </div>
        <div
          ref={scroller}
          className="overflow-x-auto px-4 pb-4 sm:px-6 lg:min-h-0 lg:flex-1 lg:overflow-auto"
        >
          <GraphCanvas layout={layout} selection={selection} onSelect={select} />
        </div>
      </div>
      <div
        ref={detail}
        className="scroll-mt-4 border-t border-line px-4 py-5 sm:px-6 lg:min-h-0 lg:overflow-y-auto lg:border-t-0 lg:border-l"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={selectionKey(selection)}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0, transition: { duration: 0.2, ease: EASE_OUT } }}
            exit={{ opacity: 0, transition: { duration: 0.12 } }}
          >
            {body}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}
