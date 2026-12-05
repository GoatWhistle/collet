"use client"

import { SparklesIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { useBriefing, useCreateBriefing } from "@/lib/api"
import { errorKey, useT } from "@/lib/i18n"

export function BriefingBlock({ runId }: { readonly runId: string }) {
  const { t } = useT()
  const briefing = useBriefing(runId)
  const create = useCreateBriefing(runId)
  const data = briefing.data?.briefing
  if (data === undefined) return null
  if (data === null)
    return (
      <div className="grid gap-2">
        <Button
          variant="outline"
          className="h-11 justify-start rounded-xl"
          disabled={create.isPending}
          aria-busy={create.isPending}
          onClick={() => create.mutate()}
        >
          {create.isPending ? <Spinner /> : <SparklesIcon />}
          {create.isPending ? t("run.chat.briefing.creating") : t("run.chat.briefing.create")}
        </Button>
        {create.isError && (
          <p role="alert" className="px-1 text-sm text-muted-foreground">
            {t(errorKey(create.error))}
          </p>
        )}
      </div>
    )
  return (
    <section className="grid gap-3 rounded-2xl bg-muted/60 p-4">
      <span className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground">
        <SparklesIcon className="size-4" aria-hidden="true" />
        {t("run.chat.briefing.title")}
      </span>
      <p lang="ru" className="text-sm text-pretty">
        {data.summary}
      </p>
      {data.attention.length > 0 && (
        <ul className="grid gap-1.5 text-sm">
          {data.attention.map((item) => (
            <li key={item} lang="ru" className="flex gap-2">
              <span className="mt-2 size-1.5 shrink-0 rounded-full bg-warning" aria-hidden="true" />
              {item}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
