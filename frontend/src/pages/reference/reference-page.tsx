import { useSearchParams } from "react-router"
import {
  CATALOG_TABLES,
  CatalogTable,
  type CatalogTableId,
  catalogCount,
  LinkSchema,
  useCatalog,
  useColumnLinks,
} from "@/entities/reference"
import { useDocumentTitle, useErrorText, useTranslation } from "@/shared/i18n"
import { Card, ErrorState, PageHeader, Skeleton, type TabItem, Tabs, tabPanelId } from "@/shared/ui"
import styles from "./reference-page.module.css"

type TabId = CatalogTableId | "links"

const PREFIX = "reference"

function isTab(value: string | null): value is TabId {
  return value === "links" || (CATALOG_TABLES as readonly string[]).includes(value ?? "")
}

function LinksPanel() {
  const { t } = useTranslation()
  const errorText = useErrorText()
  const links = useColumnLinks()
  if (links.isPending) return <Skeleton shape="block" />
  if (links.isError)
    return (
      <ErrorState
        title={t("reference:error")}
        description={errorText(links.error)}
        onRetry={() => void links.refetch()}
        retryPending={links.isFetching}
      />
    )
  return <LinkSchema data={links.data} />
}

export function ReferencePage() {
  const { t } = useTranslation()
  const errorText = useErrorText()
  useDocumentTitle(t("reference:title"))
  const [params, setParams] = useSearchParams()
  const raw = params.get("tab")
  const tab: TabId = isTab(raw) ? raw : "machines"
  const catalog = useCatalog()
  const items: TabItem<TabId>[] = [
    ...CATALOG_TABLES.map((table) => ({
      value: table,
      label: t(`reference:tab.${table}`),
      count: catalog.data === undefined ? undefined : catalogCount(catalog.data, table),
    })),
    { value: "links", label: t("reference:tab.links") },
  ]
  const select = (next: TabId) => setParams({ tab: next }, { replace: true })
  return (
    <div className={styles.page}>
      <PageHeader title={t("reference:title")} description={t("reference:description")} />
      <Card as="div">
        <Tabs
          label={t("reference:tabs")}
          items={items}
          value={tab}
          onChange={select}
          idPrefix={PREFIX}
        />
        <div
          role="tabpanel"
          id={tabPanelId(PREFIX, tab)}
          aria-labelledby={`${PREFIX}-tab-${tab}`}
          className={styles.panel}
        >
          <p className={styles.source}>{t(`reference:source.${tab}`)}</p>
          {tab === "links" ? (
            <LinksPanel />
          ) : catalog.isPending ? (
            <Skeleton lines={8} />
          ) : catalog.isError ? (
            <ErrorState
              title={t("reference:error")}
              description={errorText(catalog.error)}
              onRetry={() => void catalog.refetch()}
              retryPending={catalog.isFetching}
            />
          ) : (
            <CatalogTable catalog={catalog.data} table={tab} />
          )}
        </div>
      </Card>
    </div>
  )
}
