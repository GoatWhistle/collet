"use client"

import { WrenchIcon } from "lucide-react"
import { useMemo, useState } from "react"
import { toast } from "sonner"
import { ErrorState } from "@/components/states/error-state"
import { Skeleton } from "@/components/ui/skeleton"
import { useCatalog, useDeleteResource } from "@/lib/api"
import { errorKey, useDocumentTitle, useT } from "@/lib/i18n"
import { GalleryPort } from "./gallery-port"
import { ToolDialog } from "./tool-dialog"
import { FAMILIES, groupTools } from "./tool-family"
import { ToolSection } from "./tool-section"
import { useFresh, useStagger } from "./use-fresh"
import { useDelayed, useWebgl } from "./use-webgl"

const SLOTS = ["one", "two", "three", "four", "five"]

function ToolSkeleton() {
  const shown = useDelayed(true)
  if (!shown) return null
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5" aria-hidden="true">
      {SLOTS.map((slot) => (
        <Skeleton key={slot} className="aspect-[3/4] rounded-2xl" />
      ))}
    </div>
  )
}

export function ToolGallery() {
  const { t } = useT()
  useDocumentTitle("tools.title")
  const catalog = useCatalog()
  const remove = useDeleteResource()
  const webgl = useWebgl()
  const [hovered, setHovered] = useState<string | null>(null)
  const groups = useMemo(
    () => (catalog.data === undefined ? null : groupTools(catalog.data)),
    [catalog.data],
  )
  const ids = useMemo(
    () => catalog.data?.resources.map((tool) => tool.resource_id) ?? [],
    [catalog.data],
  )
  const [fresh, setFresh] = useFresh("tool", ids)
  const delay = useStagger(ids, catalog.isSuccess)

  const onDelete = (id: string) =>
    remove.mutate(id, {
      onSuccess: () => toast.success(t("tools.deleted", { id })),
      onError: (error) => toast.error(t(errorKey(error))),
    })

  return (
    <div className="mx-auto grid w-full max-w-7xl gap-12 px-4 pt-10 pb-16 md:px-8 md:pt-14">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-1.5">
          <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">{t("tools.title")}</h1>
          <p className="text-muted-foreground">
            {catalog.data === undefined ? t("tools.lead") : t("tools.count", { count: ids.length })}
          </p>
        </div>
        {catalog.data !== undefined && <ToolDialog catalog={catalog.data} onCreated={setFresh} />}
      </header>
      {catalog.isPending && <ToolSkeleton />}
      {catalog.isError && <ErrorState error={catalog.error} onRetry={() => catalog.refetch()} />}
      {catalog.isSuccess && ids.length === 0 && (
        <div className="grid min-h-72 place-items-center rounded-2xl border border-dashed p-10 text-center">
          <div className="grid justify-items-center gap-3">
            <WrenchIcon className="size-8 text-muted-foreground" aria-hidden="true" />
            <p className="font-medium">{t("tools.empty.title")}</p>
            <p className="max-w-xs text-sm text-muted-foreground">{t("tools.empty.body")}</p>
          </div>
        </div>
      )}
      {groups !== null &&
        FAMILIES.map((family) => (
          <ToolSection
            key={family}
            family={family}
            tools={groups[family]}
            webgl={webgl === true}
            hovered={hovered}
            fresh={fresh}
            delay={delay}
            onHover={setHovered}
            onDelete={onDelete}
          />
        ))}
      {webgl === true && ids.length > 0 && <GalleryPort />}
    </div>
  )
}
