import { byId, icon } from "./dom.js";
import { appear, motion, stopMotion } from "./motion.js";
import { bindDivider } from "./divider.js";
import { renderSource } from "./sources.js";

const workspace = byId("workspace");
const journal = byId("journal");
const splitter = byId("splitter");
const phone = matchMedia("(max-width: 47.99rem)");
const resizeWidgetHeight = bindDivider(byId("widget-top"), {
  property: "--widget-height",
  initial: 42 * parseFloat(getComputedStyle(document.documentElement).fontSize),
  min: 280,
  maximum: height => height - 2 * (parseFloat(getComputedStyle(journal).bottom) || 0),
  direction: -1
});
let leave = () => {};
let previous = "full";
const cases = new Map([["#page", "full"], ["#side", "dock"], ["#widget", "widget"]]);
let compact = "dock";
let opener = null;
let away = false;

function history(open, restore = true) {
  stopMotion(byId("history"));
  journal.classList.toggle("history-open", open);
  byId("show-history").setAttribute("aria-expanded", String(open));
  journal.querySelector(".conversation").inert = open;
  byId("source").inert = open;
  splitter.inert = open;
  byId("widget-splitter").inert = open;
  byId("widget-top").inert = open;
  if (open) {
    appear(byId("history"), "translateX(-22px)", "--dur-panel");
    appear(byId("scrim"), "none", "--dur-fast");
    byId("dismiss-history").focus();
  }
  else if (restore && byId("show-history").offsetWidth) byId("show-history").focus();
}

function setMode(mode) {
  stopMotion(journal);
  const old = workspace.dataset.mode;
  history(false, false);
  workspace.dataset.mode = mode;
  if (mode === "widget") resizeWidgetHeight();
  const toggle = byId("toggle-mode");
  toggle.title = mode === "full" ? (compact === "widget" ? "Вернуть в виджет" : "Открыть чат сбоку") : "Развернуть чат";
  toggle.setAttribute("aria-label", toggle.title);
  toggle.replaceChildren(icon(mode === "full" ? "panelRight" : "expand"));
  if (mode !== "closed") previous = mode;
  else leave();
  if (old !== mode && mode !== "closed") appear(journal, old === "dock" ? "translateX(8px)" : "translateX(18px)", "--dur-panel");
}

async function closePanel() {
  leave();
  const finished = await motion(journal, [{ opacity: 1 }, { opacity: 0, transform: "translateX(12px)" }], "--dur-fast-exit");
  if (!finished) return;
  setMode("closed");
  byId("launcher").focus();
  appear(byId("launcher"), "translateY(4px)", "--dur-fast");
}

async function closeHistory() {
  const finished = await motion(byId("history"), [{ opacity: 1 }, { opacity: 0, transform: "translateX(-14px)" }], "--dur-fast-exit");
  if (finished) history(false);
}

function selectCase() {
  const hash = cases.has(location.hash) ? location.hash : "#page";
  const mode = cases.get(hash);
  compact = mode === "widget" ? "widget" : "dock";
  for (const link of document.querySelectorAll(".scenarios a")) {
    if (link.hash === hash) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  if (mode === "widget" && phone.matches) {
    previous = mode;
    setMode("closed");
  } else setMode(mode);
}

function mark(control) {
  opener?.removeAttribute("aria-current");
  opener = control ?? null;
  opener?.setAttribute("aria-current", "true");
}

function backToAnswer() {
  if (!away) return;
  away = false;
  byId("source-back").hidden = true;
  byId("launcher").hidden = false;
  setMode(previous);
  if (opener?.isConnected) {
    opener.scrollIntoView({ block: "center" });
    opener.focus({ preventScroll: true });
  } else byId("close").focus();
}

export async function openSource(ref, control) {
  mark(control);
  const cited = renderSource(ref, control?.dataset.number ?? "");
  if (phone.matches || workspace.dataset.mode === "widget") {
    await closePanel();
    if (!away) window.history.pushState({ source: true }, "");
    away = true;
    byId("source-back").hidden = false;
    byId("launcher").hidden = true;
  } else setMode("dock");
  byId("source-title").focus({ preventScroll: true });
  cited?.scrollIntoView({ block: "center" });
  appear(byId("source-content"), "none", "--dur-fast");
}

export function dismissHistory() {
  history(false, false);
}

export function bindSurface({ onLeave } = {}) {
  if (onLeave) leave = onLeave;
  for (const node of document.querySelectorAll("[data-icon]")) node.append(icon(node.dataset.icon));
  for (const node of document.querySelectorAll("button[aria-label]")) node.title = node.getAttribute("aria-label");
  byId("source-title").tabIndex = -1;
  byId("close").onclick = closePanel;
  byId("launcher").onclick = () => {
    if (away) return window.history.back();
    setMode(previous);
    byId("close").focus();
  };
  byId("source-back").onclick = () => window.history.back();
  window.addEventListener("popstate", backToAnswer);
  byId("toggle-mode").onclick = () => setMode(workspace.dataset.mode === "full" ? compact : "full");
  byId("show-history").onclick = () => history(true);
  byId("dismiss-history").onclick = byId("scrim").onclick = closeHistory;
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && journal.classList.contains("history-open")) closeHistory();
  });
  const resizePanel = bindDivider(splitter, { property: "--panel", initial: 480, min: 350, maximum: w => Math.min(840, w - 280), direction: -1 });
  const resizeWidget = bindDivider(byId("widget-splitter"), { property: "--widget", initial: 408, min: 350, maximum: w => Math.min(600, w - 120), direction: -1 });
  const resizeHistory = bindDivider(byId("history-splitter"), { property: "--rail", initial: 264, min: 200, maximum: w => Math.min(480, w - 440), direction: 1 });
  window.addEventListener("hashchange", selectCase);
  for (const link of document.querySelectorAll(".scenarios a")) {
    link.onclick = event => {
      if (link.hash === location.hash && !event.ctrlKey && !event.metaKey) selectCase();
    };
  }
  phone.addEventListener("change", () => history(false, false));
  const updateSize = () => {
    document.body.style.setProperty("--visible-height", (window.visualViewport?.height ?? window.innerHeight) + "px");
    resizePanel();
    resizeWidget();
    resizeHistory();
    if (workspace.dataset.mode === "widget") resizeWidgetHeight();
  };
  window.addEventListener("resize", updateSize);
  window.visualViewport?.addEventListener("resize", updateSize);
  updateSize();
  selectCase();
}
