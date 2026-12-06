"use client"

import { SearchIcon, WrenchIcon } from "lucide-react"
import { useEffect, useMemo, useState } from "react"
import { toast } from "sonner"
import { ErrorState } from "@/components/states/error-state"
import { GalleryPort } from "@/components/three"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { type CatalogResource, useCatalog, useDeleteResource } from "@/lib/api"
import { errorKey, useDocumentTitle, useT } from "@/lib/i18n"
import { ToolDialog } from "./tool-dialog"
import { FAMILIES, type Family, groupTools } from "./tool-family"
import { ToolGrid } from "./tool-grid"
import { ToolPreview } from "./tool-preview"
import { matchesTool } from "./tool-search"
import { ToolSheet } from "./tool-sheet"
import { isDocked, useDocked } from "./use-docked"
import { useFresh } from "./use-fresh"
import { linkedTool, useToolSelection } from "./use-tool-selection"
import { useDelayed, useWebgl } from "./use-webgl"

const SLOTS = ["one", "two", "three", "four", "five", "six"]

function ToolSkeleton() {
  const shown = useDelayed(true)
  if (!shown) return null
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_26rem]" aria-hidden="true">
      <div className="grid grid-cols-2 content-start gap-3 sm:grid-cols-3 xl:grid-cols-4">
        {SLOTS.map((slot) => (
          <Skeleton key={slot} className="aspect-[4/5] rounded-lg" />
        ))}
      </div>
      <Skeleton className="aspect-square rounded-xl" />
    </div>
  )
}

function familyIndex(groups: Record<Family, CatalogResource[]> | null): Map<string, Family> {
  const index = new Map<string, Family>()
  if (groups !== null)
    for (const family of FAMILIES)
      for (const tool of groups[family]) index.set(tool.resource_id, family)
  return index
}

function viewOf(
  groups: Record<Family, CatalogResource[]> | null,
  families: ReadonlyMap<string, Family>,
  tab: Family | null,
  chosen: string | null,
  query: string,
) {
  const present = FAMILIES.filter((family) => (groups?.[family].length ?? 0) > 0)
  const remembered = chosen === null ? undefined : families.get(chosen)
  const family = tab ?? remembered ?? present[0] ?? "cutting"
  const searching = query.trim() !== ""
  const found =
    groups === null
      ? []
      : FAMILIES.flatMap((item) => groups[item].filter((tool) => matchesTool(tool, query)))
  const visible = searching ? found : (groups?.[family] ?? [])
  const selected = visible.find((tool) => tool.resource_id === chosen) ?? visible[0]
  return { present, family, searching, found, selected }
}

function EmptyTools() {
  const { t } = useT()
  return (
    <div className="grid min-h-72 place-items-center rounded-lg border border-dashed border-line-strong bg-sunken/40 p-10 text-center">
      <div className="grid justify-items-center gap-3">
        <WrenchIcon className="size-8 text-muted-foreground" aria-hidden="true" />
        <p className="font-medium">{t("tools.empty.title")}</p>
        <p className="max-w-xs text-sm text-muted-foreground">{t("tools.empty.body")}</p>
      </div>
    </div>
  )
}

export function ToolGallery() {
  const { t } = useT()
  useDocumentTitle("tools.title")
  const catalog = useCatalog()
  const remove = useDeleteResource()
  const webgl = useWebgl()
  const [query, setQuery] = useState("")
  const [tab, setTab] = useState<Family | null>(null)
  const [chosen, select, forget] = useToolSelection()
  const docked = useDocked()
  const [sheet, setSheet] = useState(false)
  useEffect(() => setSheet(linkedTool() && !isDocked()), [])
  useEffect(() => {
    if (docked) setSheet(false)
  }, [docked])
  const groups = useMemo(
    () => (catalog.data === undefined ? null : groupTools(catalog.data)),
    [catalog.data],
  )
  const ids = useMemo(
    () => catalog.data?.resources.map((tool) => tool.resource_id) ?? [],
    [catalog.data],
  )
  const families = useMemo(() => familyIndex(groups), [groups])
  const [fresh, setFresh] = useFresh("tool", ids)
  const { present, family, searching, found, selected } = viewOf(
    groups,
    families,
    tab,
    chosen,
    query,
  )

  const onDelete = (id: string) =>
    remove.mutate(id, {
      onSuccess: () => {
        setSheet(false)
        forget()
        toast.success(t("tools.deleted", { id }))
      },
      onError: (error) => toast.error(t(errorKey(error))),
    })
  const onCreated = (id: string) => {
    setFresh(id)
    setQuery("")
    setTab(null)
    select(id)
    setSheet(!isDocked())
  }
  const list = (tools: readonly CatalogResource[], label: string) =>
    tools.length === 0 ? (
      <p className="px-1 py-6 text-muted-foreground">{t("tools.nothing")}</p>
    ) : (
      <ToolGrid
        tools={tools}
        families={families}
        selected={selected?.resource_id ?? null}
        fresh={fresh}
        label={label}
        webgl={webgl === true}
        flat={webgl === false}
        onSelect={select}
        onOpen={() => setSheet(!isDocked())}
      />
    )

  const preview = (tool: CatalogResource) => (
    <ToolPreview
      tool={tool}
      family={families.get(tool.resource_id) ?? family}
      webgl={webgl === true}
      flat={webgl === false}
      onDelete={() => onDelete(tool.resource_id)}
    />
  )

  return (
    <div className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-8 px-4 pt-10 pb-16 md:px-8 md:pt-14">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-headline">{t("tools.title")}</h1>
        {catalog.data !== undefined && <ToolDialog catalog={catalog.data} onCreated={onCreated} />}
      </header>
      {catalog.isPending && <ToolSkeleton />}
      {catalog.isError && <ErrorState error={catalog.error} onRetry={() => catalog.refetch()} />}
      {catalog.isSuccess && ids.length === 0 && <EmptyTools />}
      {groups !== null && ids.length > 0 && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_26rem] lg:items-start">
          <Tabs
            value={family}
            onValueChange={(value) => setTab(value as Family)}
            className="grid min-w-0 grid-cols-1 content-start gap-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              {!searching && (
                <div
                  data-scroll-x
                  className="-mx-4 w-[calc(100%+2rem)] overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:w-auto sm:px-0"
                >
                  <TabsList>
                    {present.map((item) => (
                      <TabsTrigger key={item} value={item}>
                        {t(`tools.family.${item}`)}
                      </TabsTrigger>
                    ))}
                  </TabsList>
                </div>
              )}
              <div className="relative w-full sm:ml-auto sm:w-72">
                <SearchIcon
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle-foreground"
                  aria-hidden="true"
                />
                <Input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={t("tools.search")}
                  aria-label={t("tools.search")}
                  className="pl-9"
                />
              </div>
            </div>
            {searching
              ? list(found, t("tools.title"))
              : present.map((item) => (
                  <TabsContent key={item} value={item}>
                    {list(groups[item], t(`tools.family.${item}`))}
                  </TabsContent>
                ))}
          </Tabs>
          {selected !== undefined && docked && (
            <div className="lg:sticky lg:top-[calc(var(--header-height)+1.5rem)]">
              {preview(selected)}
            </div>
          )}
        </div>
      )}
      {selected !== undefined && !docked && (
        <ToolSheet
          title={t("tools.scene", { id: selected.resource_id })}
          open={sheet}
          onOpenChange={setSheet}
        >
          {preview(selected)}
        </ToolSheet>
      )}
      {webgl === true && ids.length > 0 && <GalleryPort />}
    </div>
  )
}
