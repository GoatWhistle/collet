import { Vector3 } from "three"

const TOKENS = {
  paper: "--surface-sunken",
  pad: "--surface-raised",
  ink: "--text-primary",
  accent: "--action-primary",
  danger: "--status-danger",
} as const

type Role = keyof typeof TOKENS

export type Palette = Readonly<Record<Role, { value: Vector3 }>>

const BYTE = 255

function readColor(probe: HTMLElement, context: CanvasRenderingContext2D, token: string): Vector3 {
  probe.style.color = `var(${token})`
  context.clearRect(0, 0, 1, 1)
  context.fillStyle = getComputedStyle(probe).color
  context.fillRect(0, 0, 1, 1)
  const [red = 0, green = 0, blue = 0] = context.getImageData(0, 0, 1, 1).data
  return new Vector3(red / BYTE, green / BYTE, blue / BYTE)
}

export function createPalette(): Palette {
  return {
    paper: { value: new Vector3() },
    pad: { value: new Vector3() },
    ink: { value: new Vector3() },
    accent: { value: new Vector3() },
    danger: { value: new Vector3() },
  }
}

export function refreshPalette(palette: Palette, host: HTMLElement): void {
  const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true })
  if (context === null) return
  const probe = document.createElement("span")
  probe.hidden = true
  host.append(probe)
  for (const role of Object.keys(TOKENS) as Role[])
    palette[role].value.copy(readColor(probe, context, TOKENS[role]))
  probe.remove()
}
