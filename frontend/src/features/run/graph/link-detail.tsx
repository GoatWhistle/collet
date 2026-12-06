"use client"

import { ArrowDownIcon, BookOpenIcon, LayersIcon, LockIcon } from "lucide-react"
import { useT } from "@/lib/i18n"
import type { GraphNode, Link } from "./layout"
import { useRuleLabel } from "./use-rule-label"

type Rule = Link["rule"]

function RuleCard({ rule }: { readonly rule: Rule }) {
  const { t } = useT()
  const label = useRuleLabel()
  const text =
    rule.kind === "part"
      ? t("graph.rule.partText")
      : rule.kind === "engineer"
        ? t("graph.rule.engineerText")
        : rule.text
  const table = rule.table
  return (
    <section className="well grid gap-1.5 rounded-lg p-3 text-sm">
      <p className="flex items-center gap-2 font-medium">
        <BookOpenIcon className="size-4 shrink-0 text-signal-ink" aria-hidden="true" />
        {label.title(rule)}
        {rule.title !== "" && (
          <span lang="ru" className="font-normal text-muted-foreground first-letter:uppercase">
            {rule.title}
          </span>
        )}
      </p>
      {text !== "" && (
        <p lang="ru" className="text-pretty">
          {text}
        </p>
      )}
      {(table === "RULES" || table === "A04" || table === "A05_02") && (
        <p className="text-xs text-muted-foreground">{t(`graph.rule.table.${table}`)}</p>
      )}
    </section>
  )
}

function Pair({
  link,
  names,
  onNode,
}: {
  readonly link: Link
  readonly names: ReadonlyMap<string, GraphNode>
  readonly onNode: (id: string) => void
}) {
  const { t } = useT()
  const name = (id: string) => names.get(id)?.step?.name ?? names.get(id)?.blocked?.name ?? ""
  return (
    <li className="grid gap-1 border-t border-line pt-2.5 first:border-t-0 first:pt-0">
      {[link.before, link.after].map((id, index) => (
        <button
          key={id}
          type="button"
          aria-label={t("graph.link.operation", { id })}
          onClick={() => onNode(id)}
          className="grid min-h-9 w-full grid-cols-[1rem_3.25rem_minmax(0,1fr)] items-center gap-2 rounded-md px-2 text-left outline-none transition-colors hover:bg-surface-3/70 focus-visible:ring-3 focus-visible:ring-ring/50 max-sm:min-h-11"
        >
          {index === 1 ? (
            <ArrowDownIcon className="size-3.5 text-muted-foreground" aria-hidden="true" />
          ) : (
            <span />
          )}
          <span className="font-medium tabular-nums">{id}</span>
          <span lang="ru" className="truncate text-muted-foreground">
            {name(id)}
          </span>
        </button>
      ))}
      {link.reason !== "" && (
        <p lang="ru" className="px-2 text-pretty text-muted-foreground">
          {link.reason}
        </p>
      )}
    </li>
  )
}

export interface LinkDetailProps {
  readonly links: readonly Link[]
  readonly nodes: ReadonlyMap<string, GraphNode>
  readonly onNode: (id: string) => void
}

export function LinkDetail({ links, nodes, onNode }: LinkDetailProps) {
  const { t } = useT()
  const first = links[0]
  if (first === undefined) return null
  const single = links.length === 1
  return (
    <div className="grid gap-4 text-sm">
      <header className="grid gap-1">
        <p className="eyebrow">
          {single ? t("graph.link.eyebrow") : t("graph.link.eyebrowMany", { count: links.length })}
        </p>
        {single && (
          <p className="flex items-start gap-2 text-pretty">
            <LockIcon
              className={first.kind === "requires" ? "mt-0.5 size-4 shrink-0" : "hidden"}
              aria-hidden="true"
            />
            {first.kind === "requires" ? t("graph.link.requires") : t("graph.link.order")}
          </p>
        )}
        {single && first.datum && (
          <p className="flex items-center gap-2 text-muted-foreground">
            <LayersIcon className="size-4 shrink-0" aria-hidden="true" />
            {t("graph.link.datum")}
          </p>
        )}
      </header>
      <RuleCard rule={first.rule} />
      <ul className="grid gap-2.5">
        {links.map((link) => (
          <Pair key={`${link.before}>${link.after}`} link={link} names={nodes} onNode={onNode} />
        ))}
      </ul>
    </div>
  )
}
