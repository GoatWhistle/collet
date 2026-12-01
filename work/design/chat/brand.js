const darkScheme = /@media\s*\(prefers-color-scheme:\s*dark\)/g;

function scoped(svg) {
  for (const style of svg.querySelectorAll("style")) {
    style.textContent = style.textContent
      .replaceAll(".mark-", ".product-mark .mark-")
      .replace(darkScheme, ':root[data-theme="dark"]');
  }
  svg.removeAttribute("width");
  svg.removeAttribute("height");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  return svg;
}

export async function placeProductMark() {
  const slots = document.querySelectorAll(".product-mark");
  try {
    const response = await fetch("assets/mark.svg");
    if (!response.ok) return;
    const parsed = new DOMParser().parseFromString(await response.text(), "image/svg+xml").documentElement;
    if (parsed.localName !== "svg") return;
    for (const script of parsed.querySelectorAll("script, foreignObject")) script.remove();
    const mark = scoped(document.importNode(parsed, true));
    slots.forEach((slot, index) => {
      const copy = index ? mark.cloneNode(true) : mark;
      if (index) copy.querySelectorAll("style").forEach(style => style.remove());
      slot.replaceChildren(copy);
    });
  } catch {}
}
