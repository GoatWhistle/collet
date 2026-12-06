"use client"

import { ServerCogIcon } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"
import { AgentSequence } from "@/components/states/agent-sequence"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Spinner } from "@/components/ui/spinner"
import { type RunReport, useCatalog, useRerun } from "@/lib/api"
import { errorKey, useT } from "@/lib/i18n"
import { ConditionRow } from "./condition-row"

interface Conditions {
  readonly available: Record<string, boolean>
  readonly load: Record<string, number>
}

function initial(report: RunReport): Conditions {
  return {
    available: Object.fromEntries(
      report.availability.map((entry) => [String(entry[0]), entry[1] === true]),
    ),
    load: Object.fromEntries(
      (report.load ?? []).map((entry) => [String(entry[0]), Number(entry[1])]),
    ),
  }
}

function changes<T>(next: Record<string, T>, before: Record<string, T>): Record<string, T> {
  return Object.fromEntries(Object.entries(next).filter(([id, value]) => before[id] !== value))
}

export function ConditionsDialog({ report }: { readonly report: RunReport }) {
  const { t } = useT()
  const router = useRouter()
  const catalog = useCatalog()
  const rerun = useRerun(report.run_id)
  const [open, setOpen] = useState(false)
  const [state, setState] = useState(() => initial(report))
  const before = initial(report)
  const availability = changes(state.available, before.available)
  const load = changes(state.load, before.load)
  const dirty = Object.keys(availability).length + Object.keys(load).length > 0
  const models = new Map(
    (catalog.data?.machines ?? []).map((machine) => [machine.machine_id, machine.model]),
  )
  const submit = () =>
    rerun.mutate(
      { availability, load },
      {
        onSuccess: (created) => {
          setOpen(false)
          toast.success(t("run.conditions.done"))
          router.push(`/runs/${created.run_id}`)
        },
      },
    )
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (rerun.isPending) return
        setOpen(next)
        if (next) setState(initial(report))
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" className="h-10 max-sm:size-11 max-sm:px-0">
          <ServerCogIcon data-icon="inline-start" aria-hidden="true" />
          <span className="max-sm:sr-only">{t("run.conditions.open")}</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("run.conditions.title")}</DialogTitle>
          <DialogDescription>{t("run.conditions.description")}</DialogDescription>
        </DialogHeader>
        {rerun.isPending ? (
          <AgentSequence className="py-2" />
        ) : (
          <ul className="-mx-3 grid max-h-[55svh] gap-1 overflow-y-auto">
            {Object.keys(before.available).map((id) => (
              <ConditionRow
                key={id}
                id={id}
                model={models.get(id)}
                available={state.available[id] ?? true}
                load={state.load[id] ?? 0}
                onAvailable={(value) =>
                  setState((current) => ({
                    ...current,
                    available: { ...current.available, [id]: value },
                  }))
                }
                onLoad={(value) =>
                  setState((current) => ({ ...current, load: { ...current.load, [id]: value } }))
                }
              />
            ))}
          </ul>
        )}
        {rerun.isError && (
          <p role="alert" className="text-sm text-destructive">
            {t(errorKey(rerun.error))}
          </p>
        )}
        <DialogFooter>
          <Button
            size="lg"
            className="h-11 w-full"
            disabled={!dirty || rerun.isPending}
            aria-busy={rerun.isPending}
            onClick={submit}
          >
            {rerun.isPending && <Spinner />}
            {dirty ? t("run.conditions.submit") : t("run.conditions.unchanged")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
