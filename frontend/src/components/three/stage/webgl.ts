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
