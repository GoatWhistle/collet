"use client"

import Link from "next/link"
import { useT } from "@/lib/i18n"
import type { RunChanges } from "./use-changes"

export function ChangesSummary({ changes }: { readonly changes: RunChanges }) {
  const { t } = useT()
  const counts = [
    changes.moved > 0 && t("changes.moved", { count: changes.moved }),
    changes.lost > 0 && t("changes.lost", { count: changes.lost }),
    changes.added > 0 && t("changes.added", { count: changes.added }),
  ].filter((part) => part !== false)
  const switched = changes.switched.map(([machine, on]) =>
    t(on ? "changes.machineOn" : "changes.machineOff", { machine }),
  )
  return (
    <div className="mx-2 mt-2 grid gap-1 rounded-lg border border-line bg-surface-1 px-3 py-2.5 text-sm">
      <p className="font-medium text-pretty">
        {switched.length > 0 ? switched.join(", ") : t("changes.sameConditions")}
      </p>
      <p className="text-pretty text-muted-foreground">
        {counts.length > 0 ? counts.join(", ") : t("changes.none")}
      </p>
      <Link
        href={`/runs/${changes.parent}`}
        className="justify-self-start text-signal-ink underline-offset-4 hover:underline"
      >
        {t("changes.previous")}
      </Link>
    </div>
  )
}
