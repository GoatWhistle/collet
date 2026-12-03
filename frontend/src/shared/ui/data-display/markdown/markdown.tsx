import { clsx } from "clsx"
import {
  type ComponentPropsWithoutRef,
  createContext,
  isValidElement,
  type ReactNode,
  use,
  useMemo,
} from "react"
import ReactMarkdown, { type Components } from "react-markdown"
import rehypeKatex from "rehype-katex"
import remarkGfm from "remark-gfm"
import remarkMath from "remark-math"
import { useTranslation } from "../../../i18n"
import { ScrollArea } from "../../layout/scroll-area/scroll-area"
import { ChartBlock } from "./chart-block"
import { CodeBlock } from "./code-block"
import styles from "./markdown.module.css"
import { normalizeMath } from "./math-delimiters"
import { SvgFigure } from "./svg-figure"

export interface BlockRendererProps {
  readonly source: string
  readonly language: string
  readonly streaming: boolean
}

export type BlockRenderer = (props: BlockRendererProps) => ReactNode

export type BlockRenderers = Readonly<Record<string, BlockRenderer>>

export const DEFAULT_BLOCKS: BlockRenderers = {
  chart: ({ source, streaming }) => <ChartBlock source={source} streaming={streaming} />,
  svg: ({ source, streaming }) => <SvgFigure source={source} streaming={streaming} />,
}

export interface MarkdownProps {
  readonly children: string
  readonly blocks?: BlockRenderers | undefined
  readonly streaming?: boolean | undefined
  readonly lang?: string | undefined
  readonly className?: string | undefined
}

interface BlockContext {
  readonly blocks: BlockRenderers
  readonly streaming: boolean
}

const BlocksContext = createContext<BlockContext>({ blocks: DEFAULT_BLOCKS, streaming: false })

const LANGUAGE_CLASS = /language-([\w-]+)/

interface CodeElementProps {
  readonly className?: string
  readonly children?: ReactNode
}

function textOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node)
  if (Array.isArray(node)) return node.map(textOf).join("")
  return ""
}

function Pre({ children }: ComponentPropsWithoutRef<"pre">) {
  const { blocks, streaming } = use(BlocksContext)
  const code = isValidElement<CodeElementProps>(children) ? children.props : {}
  const language = LANGUAGE_CLASS.exec(code.className ?? "")?.[1] ?? ""
  const source = textOf(code.children).replace(/\n$/, "")
  const render = blocks[language]
  if (render !== undefined) return <>{render({ source, language, streaming })}</>
  return <CodeBlock source={source} language={language} />
}

function Table(props: ComponentPropsWithoutRef<"table">) {
  const { t } = useTranslation()
  return (
    <ScrollArea
      axis="inline"
      className={styles.tableScroll}
      tabIndex={0}
      aria-label={t("common:table.region")}
    >
      <table {...props} />
    </ScrollArea>
  )
}

function Anchor({ href, children }: ComponentPropsWithoutRef<"a">) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  )
}

const COMPONENTS: Components = { pre: Pre, table: Table, a: Anchor }
const REMARK = [remarkGfm, remarkMath]
const REHYPE = [[rehypeKatex, { throwOnError: false, strict: "ignore" }]] as const

export function Markdown({ children, blocks, streaming = false, lang, className }: MarkdownProps) {
  const context = useMemo(
    () => ({ blocks: { ...DEFAULT_BLOCKS, ...blocks }, streaming }),
    [blocks, streaming],
  )
  return (
    <BlocksContext value={context}>
      <div className={clsx(styles.markdown, className)} lang={lang} data-streaming={streaming}>
        <ReactMarkdown
          remarkPlugins={REMARK}
          rehypePlugins={REHYPE as unknown as never}
          components={COMPONENTS}
        >
          {normalizeMath(children)}
        </ReactMarkdown>
      </div>
    </BlocksContext>
  )
}
