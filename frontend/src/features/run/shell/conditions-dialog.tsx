"use client"

import { ServerCogIcon } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"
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
import { Switch } from "@/components/ui/switch"
import { type RunReport, useCatalog, useRerun } from "@/lib/api"
import { errorKey, useT } from "@/lib/i18n"

type Report = RunReport

function entries(report: Report): [string, boolean][] {
  return report.availability.map((entry) => [String(entry[0]), entry[1] === true])
}

function initial(report: Report): Record<string, boolean> {
  return Object.fromEntries(entries(report))
}

export function ConditionsDialog({ report }: { readonly report: Report }) {
  const { t } = useT()
  const router = useRouter()
  const catalog = useCatalog()
  const rerun = useRerun(report.run_id)
  const [open, setOpen] = useState(false)
  const [state, setState] = useState(() => initial(report))
  const before = initial(report)
  const changed = Object.fromEntries(
    Object.entries(state).filter(([id, value]) => before[id] !== value),
  )
  const models = new Map(
    (catalog.data?.machines ?? []).map((machine) => [machine.machine_id, machine.model]),
  )
  const submit = () =>
    rerun.mutate(changed, {
      onSuccess: (created) => {
        setOpen(false)
        toast.success(t("run.conditions.done"))
        router.push(`/runs/${created.run_id}`)
      },
    })
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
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
        <ul className="grid gap-1">
          {entries(report).map(([id]) => (
            <li key={id}>
              <label
                htmlFor={`available-${id}`}
                className="flex min-h-12 cursor-pointer items-center gap-3 rounded-md px-3 transition-colors duration-(--duration-fast) hover:bg-surface-3/70"
              >
                <span className="text-sm">{id}</span>
                <span className="truncate text-sm text-muted-foreground">{models.get(id)}</span>
                <Switch
                  id={`available-${id}`}
                  className="ml-auto"
                  checked={state[id] ?? true}
                  onCheckedChange={(value) => setState((current) => ({ ...current, [id]: value }))}
                />
              </label>
            </li>
          ))}
        </ul>
        {rerun.isError && (
          <p role="alert" className="text-sm text-destructive">
            {t(errorKey(rerun.error))}
          </p>
        )}
        <DialogFooter>
          <Button
            size="lg"
            className="h-11 w-full"
            disabled={Object.keys(changed).length === 0 || rerun.isPending}
            aria-busy={rerun.isPending}
            onClick={submit}
          >
            {rerun.isPending && <Spinner />}
            {Object.keys(changed).length === 0
              ? t("run.conditions.unchanged")
              : t("run.conditions.submit")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
