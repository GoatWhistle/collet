import { useMemo } from "react"
import { Skeleton } from "../../states/skeleton/skeleton"
import { Chart } from "../chart/chart"
import { parseChartSpec } from "../chart/chart-spec"
import styles from "./chart-block.module.css"
import { CodeBlock } from "./code-block"

export interface ChartBlockProps {
  readonly source: string
  readonly streaming: boolean
}

export function ChartBlock({ source, streaming }: ChartBlockProps) {
  const spec = useMemo(() => parseChartSpec(source), [source])
  if (spec !== null) return <Chart spec={spec} />
  if (streaming) return <Skeleton shape="block" className={styles.pending} />
  return <CodeBlock source={source} language="chart" />
}
