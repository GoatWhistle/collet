export function recordingName(name: string): string {
  return name.replace(/_+/g, " ").replace(/\s+/g, " ").trim()
}
