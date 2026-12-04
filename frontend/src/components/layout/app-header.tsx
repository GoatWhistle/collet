"use client"

import { MenuIcon, PlusIcon } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { type MessageKey, useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import { BrandMark } from "./brand-mark"
import { LocaleSwitch } from "./locale-switch"

const LINKS: readonly { readonly href: string; readonly key: MessageKey }[] = [
  { href: "/machines", key: "common.nav.machines" },
  { href: "/parts", key: "common.nav.parts" },
  { href: "/tools", key: "common.nav.tools" },
]

function NavLinks({ vertical = false }: { readonly vertical?: boolean }) {
  const { t } = useT()
  const pathname = usePathname()
  return (
    <nav className={cn("flex gap-1", vertical && "flex-col")}>
      {LINKS.map((link) => {
        const active = pathname.startsWith(link.href)
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex h-9 items-center rounded-md px-3 text-sm text-muted-foreground transition-colors hover:text-foreground",
              active && "bg-accent text-foreground",
            )}
          >
            {t(link.key)}
          </Link>
        )
      })}
    </nav>
  )
}

export function AppHeader() {
  const { t } = useT()
  const pathname = usePathname()
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/70 backdrop-blur-xl">
      <div className="flex h-14 items-center gap-4 px-4 md:px-6">
        <Link href="/" className="flex items-center gap-2.5 font-medium tracking-tight">
          <BrandMark className="size-7" />
          <span className="hidden sm:inline">{t("common.product")}</span>
        </Link>
        <div className="hidden md:block">
          <NavLinks />
        </div>
        <div className="ml-auto flex items-center gap-2">
          <div className="hidden md:block">
            <LocaleSwitch />
          </div>
          {pathname !== "/" && pathname !== "/runs/new" && (
            <Button asChild size="lg" className="h-9 px-3">
              <Link href="/runs/new">
                <PlusIcon />
                {t("common.nav.newRun")}
              </Link>
            </Button>
          )}
          <Sheet>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon-lg"
                className="md:hidden"
                aria-label={t("common.nav.menu")}
              >
                <MenuIcon />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-72 gap-6 p-6">
              <SheetTitle>{t("common.nav.menu")}</SheetTitle>
              <NavLinks vertical />
              <LocaleSwitch />
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  )
}
