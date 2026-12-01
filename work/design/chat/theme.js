import { byId, icon } from "./dom.js";

const key = "template.chat.theme";
const system = matchMedia("(prefers-color-scheme: dark)");
const root = document.documentElement;
const labels = { light: "Включить тёмную тему", dark: "Включить светлую тему" };

function chosen() {
  try {
    const value = localStorage.getItem(key);
    return value === "light" || value === "dark" ? value : null;
  } catch {
    return null;
  }
}

function apply(theme) {
  root.dataset.theme = theme;
  const toggle = byId("theme");
  toggle.replaceChildren(icon(theme === "dark" ? "sun" : "moon"));
  toggle.setAttribute("aria-label", labels[theme]);
  toggle.title = labels[theme];
  for (const mark of document.querySelectorAll("img.product-mark")) mark.src = "assets/mark.svg?theme=" + theme;
  const ground = getComputedStyle(root).getPropertyValue("--surface-base").trim();
  document.querySelector('meta[name="theme-color"]').content = ground;
}

export function bindTheme() {
  apply(chosen() ?? (system.matches ? "dark" : "light"));
  system.addEventListener("change", () => {
    if (!chosen()) apply(system.matches ? "dark" : "light");
  });
  byId("theme").onclick = () => {
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    try {
      localStorage.setItem(key, next);
    } catch {}
    apply(next);
  };
}
