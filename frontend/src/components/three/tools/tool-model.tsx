"use client"

import type { MaterialKit } from "../materials/kit"
import { Inspection } from "../models/inspection"
import { EndMill, FaceMill, Reamer, TwistDrill } from "./cutters"
import { ClampPlate, RestPlate, Tray, Vise } from "./fixtures"
import { BoreGauge, Caliper, Micrometer } from "./gauges"
import { Arbor, ColletHolder } from "./holders"
import { Lens, Profilometer, Scraper } from "./instruments"

export const TOOL_SHAPES = [
  "endMill",
  "faceMill",
  "drill",
  "reamer",
  "scraper",
  "collet",
  "arbor",
  "vise",
  "clamps",
  "rests",
  "tray",
  "caliper",
  "micrometer",
  "cmm",
  "boreGauge",
  "profilometer",
  "lens",
] as const

export type ToolShape = (typeof TOOL_SHAPES)[number]

export const CUTTER_SHAPES: readonly ToolShape[] = ["endMill", "faceMill", "drill", "reamer"]

export interface ToolModelProps {
  readonly shape: ToolShape
  readonly kit: MaterialKit
  readonly diameter?: number | null
  readonly length?: number | null
}

const DEFAULT_SIZE: Partial<Record<ToolShape, readonly [number, number]>> = {
  endMill: [10, 25],
  faceMill: [40, 8],
  drill: [8, 30],
  reamer: [10, 25],
}

export function ToolModel({ shape, kit, diameter, length }: ToolModelProps) {
  const fallback = DEFAULT_SIZE[shape] ?? [10, 25]
  const d = diameter !== null && diameter !== undefined && diameter > 0 ? diameter : fallback[0]
  const l = length !== null && length !== undefined && length > 0 ? length : fallback[1]
  switch (shape) {
    case "endMill":
      return <EndMill kit={kit} diameter={d} length={l} />
    case "faceMill":
      return <FaceMill kit={kit} diameter={d} length={l} />
    case "drill":
      return <TwistDrill kit={kit} diameter={d} length={l} />
    case "reamer":
      return <Reamer kit={kit} diameter={d} length={l} />
    case "scraper":
      return <Scraper kit={kit} />
    case "collet":
      return <ColletHolder kit={kit} />
    case "arbor":
      return <Arbor kit={kit} />
    case "vise":
      return <Vise kit={kit} />
    case "clamps":
      return <ClampPlate kit={kit} />
    case "rests":
      return <RestPlate kit={kit} />
    case "tray":
      return <Tray kit={kit} />
    case "caliper":
      return <Caliper kit={kit} />
    case "micrometer":
      return <Micrometer kit={kit} />
    case "cmm":
      return (
        <group scale={0.95} position-y={-0.95}>
          <Inspection kit={kit} />
        </group>
      )
    case "boreGauge":
      return <BoreGauge kit={kit} />
    case "profilometer":
      return <Profilometer kit={kit} />
    case "lens":
      return <Lens kit={kit} />
  }
}
