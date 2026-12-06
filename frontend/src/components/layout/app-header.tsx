"use client"

import { MenuIcon } from "lucide-react"
import { motion } from "motion/react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { type MessageKey, useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import { BrandMark } from "./brand-mark"
import { LocaleSwitch } from "./locale-switch"
import { SceneSwitch } from "./scene-switch"
import { ThemeSwitch } from "./theme-switch"

const LINKS: readonly { readonly href: string; readonly key: MessageKey }[] = [
  { href: "/machines", key: "common.nav.machines" },
  { href: "/parts", key: "common.nav.parts" },
  { href: "/tools", key: "common.nav.tools" },
  { href: "/vibration", key: "common.nav.vibration" },
]

function NavLinks({
  vertical = false,
  onNavigate,
}: {
  readonly vertical?: boolean
  readonly onNavigate?: () => void
}) {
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
            onClick={onNavigate}
            className={cn(
              "relative inline-flex h-11 items-center rounded-md px-3 text-sm text-muted-foreground transition-colors duration-(--duration-fast) hover:text-foreground md:h-9 touch:h-11",
              active && "text-foreground",
            )}
          >
            {active && (
              <motion.span
                layoutId={vertical ? "nav-active-vertical" : "nav-active"}
                className="absolute inset-0 rounded-md border border-line-strong bg-surface-3/80 inset-shadow-bevel"
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              />
            )}
            {active && !vertical && (
              <motion.span
                layoutId="nav-active-line"
                className="absolute inset-x-3 -bottom-[11px] h-px bg-signal "
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              />
            )}
            <span className="relative">{t(link.key)}</span>
          </Link>
        )
      })}
    </nav>
  )
}

export function AppHeader() {
  const { t } = useT()
  const [menu, setMenu] = useState(false)
  return (
    <header className="sticky top-0 z-40 h-(--header-height) border-b border-line bg-canvas/75 inset-shadow-bevel backdrop-blur-xl backdrop-saturate-150">
      <div className="flex h-full items-center gap-4 px-4 md:px-6">
        <Link
          href="/"
          className="-ml-1.5 flex min-h-11 items-center gap-2.5 rounded-md px-1.5 font-heading font-medium tracking-[-0.02em] md:ml-0 md:min-h-0 md:px-0 touch:min-h-11"
        >
          <BrandMark className="size-8" />
          <span className="hidden sm:inline">{t("common.product")}</span>
        </Link>
        <div className="hidden md:block">
          <NavLinks />
        </div>
        <div className="ml-auto flex items-center gap-2">
          <div className="hidden items-center gap-1 md:flex">
            <SceneSwitch />
            <ThemeSwitch />
            <LocaleSwitch />
          </div>
          <Sheet open={menu} onOpenChange={setMenu}>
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
              <NavLinks vertical onNavigate={() => setMenu(false)} />
              <div className="flex items-center gap-2">
                <LocaleSwitch />
                <ThemeSwitch />
                <SceneSwitch />
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  )
}
