"use client"

import { type MessageKey, useT } from "@/lib/i18n"
import type { TraceEntry } from "./report"
import { traceElement, traceText } from "./trace-text"

export function TraceChain({ trace }: { readonly trace: readonly TraceEntry[] }) {
  const { t, locale } = useT()
  const element = traceElement(trace)
  if (trace.length === 0 || element === null) return null
  const rows = [...new Set(trace.map((entry) => entry.stage))].map((stage) => ({
    stage,
    lines: [
      ...new Set(
        trace.filter((entry) => entry.stage === stage).map((entry) => traceText(entry, t, locale)),
      ),
    ],
  }))
  return (
    <section className="grid gap-3">
      <h2 className="text-title">{t("agents.trace.title", { element })}</h2>
      <ol className="relative grid gap-3 border-l border-line-strong pl-5">
        {rows.map(({ stage, lines }) => (
          <li
            key={stage}
            className="relative grid gap-x-4 gap-y-0.5 @lg:grid-cols-[7rem_minmax(0,1fr)]"
          >
            <span
              aria-hidden="true"
              className="absolute top-2 -left-[1.4rem] size-2 rounded-full bg-signal"
            />
            <span className="text-sm text-muted-foreground">
              {t(`agents.trace.stages.${stage}` as MessageKey)}
            </span>
            <span className="grid gap-0.5 text-pretty tabular-nums">
              {stage === "requirement" ? (
                <span>{lines.join(", ")}</span>
              ) : (
                lines.map((line) => <span key={line}>{line}</span>)
              )}
            </span>
          </li>
        ))}
      </ol>
    </section>
  )
}
