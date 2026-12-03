const FENCE = /^(\s*)(`{3,}|~{3,})/
const DISPLAY_BRACKETS = /\\\[([\s\S]+?)\\\]/g
const INLINE_BRACKETS = /\\\(([\s\S]+?)\\\)/g
const LONE_DISPLAY = /^(\s*)\$\$(.+?)\$\$\s*$/

function prose(text: string): string {
  return text
    .replace(DISPLAY_BRACKETS, (_, body: string) => `\n$$\n${body.trim()}\n$$\n`)
    .replace(INLINE_BRACKETS, (_, body: string) => `$${body.trim()}$`)
    .split("\n")
    .map((line) =>
      line.replace(
        LONE_DISPLAY,
        (_, indent: string, body: string) => `${indent}$$\n${indent}${body.trim()}\n${indent}$$`,
      ),
    )
    .join("\n")
}

export function normalizeMath(text: string): string {
  const parts: string[] = []
  let buffer: string[] = []
  let fence: string | null = null
  const flush = (convert: boolean) => {
    if (buffer.length > 0) parts.push(convert ? prose(buffer.join("\n")) : buffer.join("\n"))
    buffer = []
  }
  for (const line of text.split("\n")) {
    const marker = FENCE.exec(line)?.[2]
    if (fence === null && marker !== undefined) {
      flush(true)
      fence = marker
    } else if (fence !== null && marker !== undefined && marker.startsWith(fence)) {
      buffer.push(line)
      flush(false)
      fence = null
      continue
    }
    buffer.push(line)
  }
  flush(fence === null)
  return parts.join("\n")
}
