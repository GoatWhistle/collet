"use client"

import { ArrowLeftIcon } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { useDocumentTitle, useT } from "@/lib/i18n"

export default function NotFound() {
  const { t } = useT()
  useDocumentTitle("common.notFound.title")
  return (
    <div className="grid flex-1 place-items-center px-5 py-24">
      <div className="grid justify-items-center gap-6 text-center">
        <p className="font-mono text-6xl font-medium tracking-tight text-signal">404</p>
        <div className="grid gap-2">
          <h1 className="text-2xl font-medium tracking-tight">{t("common.notFound.title")}</h1>
          <p className="max-w-sm text-sm text-muted-foreground">{t("common.notFound.body")}</p>
        </div>
        <Button asChild variant="outline" size="lg">
          <Link href="/">
            <ArrowLeftIcon />
            {t("common.nav.home")}
          </Link>
        </Button>
      </div>
    </div>
  )
}
