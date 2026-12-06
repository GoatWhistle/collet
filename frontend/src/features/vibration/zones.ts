import { CircleCheckIcon, OctagonAlertIcon, TriangleAlertIcon } from "lucide-react"
import type { MessageKey } from "@/lib/i18n"

export type ZoneName = "A" | "B" | "C" | "D"

export interface ZoneMeta {
  readonly name: ZoneName
  readonly key: MessageKey
  readonly tone: string
  readonly Icon: typeof CircleCheckIcon
  readonly from: number
  readonly to: number
}

export const ZONES: readonly ZoneMeta[] = [
  {
    name: "A",
    key: "vibration.zones.A",
    tone: "text-success",
    Icon: CircleCheckIcon,
    from: 0,
    to: 1.1,
  },
  {
    name: "B",
    key: "vibration.zones.B",
    tone: "text-success",
    Icon: CircleCheckIcon,
    from: 1.1,
    to: 2.8,
  },
  {
    name: "C",
    key: "vibration.zones.C",
    tone: "text-warning",
    Icon: TriangleAlertIcon,
    from: 2.8,
    to: 7.1,
  },
  {
    name: "D",
    key: "vibration.zones.D",
    tone: "text-danger",
    Icon: OctagonAlertIcon,
    from: 7.1,
    to: Number.POSITIVE_INFINITY,
  },
]

export function zoneOf(name: string): ZoneMeta | undefined {
  return ZONES.find((zone) => zone.name === name)
}
