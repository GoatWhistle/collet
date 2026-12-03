import { useMemo } from "react"
import { useTranslation } from "../../../i18n"
import { Skeleton } from "../../states/skeleton/skeleton"
import { CodeBlock } from "./code-block"
import styles from "./svg-figure.module.css"

export interface SvgFigureProps {
  readonly source: string
  readonly streaming: boolean
}

interface ParsedSvg {
  readonly url: string
  readonly title: string
}

const SVG_NAMESPACE = "http://www.w3.org/2000/svg"

export function parseSvg(source: string): ParsedSvg | null {
  const text = source.trim()
  if (!text.startsWith("<svg") || typeof DOMParser === "undefined") return null
  const document = new DOMParser().parseFromString(text, "image/svg+xml")
  const root = document.documentElement
  if (document.getElementsByTagName("parsererror").length > 0 || root.localName !== "svg")
    return null
  if (!root.hasAttribute("xmlns")) root.setAttribute("xmlns", SVG_NAMESPACE)
  const title = root.querySelector("title")?.textContent ?? root.getAttribute("aria-label") ?? ""
  const markup = new XMLSerializer().serializeToString(root)
  return { url: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`, title }
}

export function SvgFigure({ source, streaming }: SvgFigureProps) {
  const { t } = useTranslation()
  const parsed = useMemo(() => parseSvg(source), [source])
  if (parsed === null)
    return streaming ? (
      <Skeleton shape="block" className={styles.pending} />
    ) : (
      <CodeBlock source={source} language="svg" />
    )
  return (
    <figure className={styles.figure}>
      <img
        className={styles.image}
        src={parsed.url}
        alt={parsed.title || t("common:figure.image")}
      />
    </figure>
  )
}
