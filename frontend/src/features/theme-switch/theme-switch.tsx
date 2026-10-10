import { useTranslation } from "@/shared/i18n"
import { THEME_CHOICES, type ThemeChoice, useTheme } from "@/shared/theme"
import { type IconName, Segmented, type SegmentedOption } from "@/shared/ui"

const CHOICE_ICON: Readonly<Record<ThemeChoice, IconName>> = {
  system: "theme-system",
  light: "theme-light",
  dark: "theme-dark",
}

export function ThemeSwitch() {
  const { t } = useTranslation()
  const { choice, setChoice } = useTheme()
  const options: SegmentedOption<ThemeChoice>[] = THEME_CHOICES.map((value) => ({
    value,
    label: t(`common:theme.${value}`),
    icon: CHOICE_ICON[value],
  }))
  return (
    <Segmented
      label={t("common:theme.legend")}
      options={options}
      value={choice}
      display="icon"
      onChange={setChoice}
    />
  )
}
