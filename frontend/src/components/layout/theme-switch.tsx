"use client"

import { MoonIcon, SunIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useT } from "@/lib/i18n"
import { useTheme } from "@/lib/theme"

export function ThemeSwitch() {
  const { t } = useT()
  const { theme, setTheme } = useTheme()
  const dark = theme === "dark"
  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={() => setTheme(dark ? "light" : "dark")}
      aria-label={t(dark ? "common.theme.light" : "common.theme.dark")}
      title={t(dark ? "common.theme.light" : "common.theme.dark")}
    >
      {dark ? <SunIcon /> : <MoonIcon />}
    </Button>
  )
}
