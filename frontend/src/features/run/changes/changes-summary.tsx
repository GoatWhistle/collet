"use client"

import Link from "next/link"
import { useT } from "@/lib/i18n"
import type { RunChanges } from "./use-changes"

export function ChangesSummary({ changes }: { readonly changes: RunChanges }) {
  const { t } = useT()
  const switched = changes.switched.map(([machine, on]) =>
    t(on ? "changes.machineOn" : "changes.machineOff", { machine }),
  )
  const text = switched.length > 0 ? switched.join(", ") : changes.same ? t("changes.none") : null
  return (
    <p className="mx-2 mt-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 rounded-lg border border-line bg-surface-1 px-3 py-2.5 text-sm">
      {text !== null && <span className="font-medium text-pretty">{text}</span>}
      <Link
        href={`/runs/${changes.parent}`}
        className="text-signal-ink underline-offset-4 hover:underline"
      >
        {t("changes.previous")}
      </Link>
    </p>
  )
}
