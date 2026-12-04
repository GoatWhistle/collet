"use client"

import { useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { type Catalog, keys, useDeleteMachine, useSetMachineAvailable } from "@/lib/api"
import { errorKey, useT } from "@/lib/i18n"

export function useMachineActions() {
  const { t } = useT()
  const client = useQueryClient()
  const toggle = useSetMachineAvailable()
  const remove = useDeleteMachine()

  const setAvailable = (id: string, available: boolean) => {
    const previous = client.getQueryData<Catalog>(keys.catalog)
    if (previous !== undefined)
      client.setQueryData<Catalog>(keys.catalog, {
        ...previous,
        machines: previous.machines.map((machine) =>
          machine.machine_id === id ? { ...machine, available } : machine,
        ),
      })
    toggle.mutate(
      { id, available },
      {
        onSuccess: () =>
          toast.success(t(available ? "machines.toggled.on" : "machines.toggled.off", { id })),
        onError: (error) => {
          if (previous !== undefined) client.setQueryData(keys.catalog, previous)
          toast.error(t(errorKey(error)))
        },
      },
    )
  }

  const deleteMachine = (id: string, onDone?: () => void) =>
    remove.mutate(id, {
      onSuccess: () => {
        toast.success(t("machines.deleted", { id }))
        onDone?.()
      },
      onError: (error) => toast.error(t(errorKey(error))),
    })

  return { setAvailable, deleteMachine, deleting: remove.isPending ? remove.variables : null }
}
