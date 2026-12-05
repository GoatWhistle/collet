"use client"

import { useT } from "@/lib/i18n"
import type { TraceEntry } from "./report"
import { traceElement, traceText } from "./trace-text"

export function TraceChain({ trace }: { readonly trace: readonly TraceEntry[] }) {
  const { t, locale } = useT()
  const element = traceElement(trace)
  const entries = [...new Map(trace.map((entry) => [`${entry.source}|${entry.value}`, entry]))]
  if (entries.length === 0 || element === null) return null
  return (
    <section className="grid gap-3">
      <h2 className="text-title">{t("agents.trace.title", { element })}</h2>
      <ol className="relative grid gap-3 border-l border-line-strong pl-5">
        {entries.map(([key, entry]) => (
          <li
            key={key}
            className="relative grid gap-x-4 gap-y-0.5 @lg:grid-cols-[10rem_minmax(0,1fr)]"
          >
            <span
              aria-hidden="true"
              className="absolute top-2 -left-[1.4rem] size-2 rounded-full bg-signal"
            />
            <span className="text-sm text-muted-foreground">
              {entry.source.replace(/ model$/, "")}
            </span>
            <span className="text-pretty tabular-nums">{traceText(entry, t, locale)}</span>
          </li>
        ))}
      </ol>
    </section>
  )
}
