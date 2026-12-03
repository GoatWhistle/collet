import { describe, expect, it } from "vitest"
import { parseChartSpec } from "@/shared/ui"
import { linearScale } from "@/shared/ui/data-display/chart/chart-scale"

describe("parseChartSpec", () => {
  it("accepts rows whose series are numbers", () => {
    const spec = parseChartSpec(
      JSON.stringify({ type: "bar", title: "T", x: "m", y: ["v"], data: [{ m: "a", v: 1 }] }),
    )
    expect(spec).toMatchObject({ type: "bar", x: "m", y: ["v"], unit: "" })
  })

  it("rejects broken JSON, missing keys and text values", () => {
    expect(parseChartSpec('{"x":"m"')).toBeNull()
    expect(parseChartSpec(JSON.stringify({ x: "m", y: ["v"], data: [{ m: "a" }] }))).toBeNull()
    expect(
      parseChartSpec(JSON.stringify({ x: "m", y: "v", data: [{ m: "a", v: "1" }] })),
    ).toBeNull()
  })
})

describe("linearScale", () => {
  it("covers the values with round ticks", () => {
    const scale = linearScale([3, 97], 4, true)
    expect(scale.min).toBe(0)
    expect(scale.max).toBeGreaterThanOrEqual(97)
    expect(scale.ticks.every((tick) => Number.isInteger(tick / 25))).toBe(true)
  })
})
