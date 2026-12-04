import { Link } from "react-router"
import { LocaleSwitch } from "@/features/locale-switch"
import { ThemeSwitch } from "@/features/theme-switch"
import { useTranslation } from "@/shared/i18n"
import { ButtonLink } from "@/shared/ui"
import styles from "./app-header.module.css"

export function AppHeader() {
  const { t } = useTranslation()
  return (
    <header className={styles.header}>
      <Link to="/" viewTransition className={styles.brand}>
        {t("common:app.name")}
      </Link>
      <div className={styles.controls}>
        <nav className={styles.nav} aria-label={t("common:nav.label")}>
          <ButtonLink to="/" variant="ghost" size="compact">
            {t("common:nav.runs")}
          </ButtonLink>
          <ButtonLink to="/reference" variant="ghost" size="compact">
            {t("common:nav.reference")}
          </ButtonLink>
          <ButtonLink to="/model" variant="ghost" size="compact">
            {t("common:nav.model")}
          </ButtonLink>
        </nav>
        <LocaleSwitch />
        <ThemeSwitch />
      </div>
    </header>
  )
}
