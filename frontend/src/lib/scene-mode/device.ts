let supported: boolean | null = null

export function hasWebGL2(): boolean {
  if (supported !== null) return supported
  if (typeof document === "undefined") return false
  try {
    supported = document.createElement("canvas").getContext("webgl2") !== null
  } catch {
    supported = false
  }
  return supported
}

export function weakDevice(): boolean {
  const device = navigator as Navigator & { readonly deviceMemory?: number }
  const cores = device.hardwareConcurrency ?? 8
  const memory = device.deviceMemory ?? 8
  return cores <= 2 || memory <= 2
}
