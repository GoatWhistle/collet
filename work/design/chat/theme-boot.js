(() => {
  let saved = null;
  try {
    saved = localStorage.getItem("template.chat.theme");
  } catch {}
  const system = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  document.documentElement.dataset.theme = saved === "light" || saved === "dark" ? saved : system;
})();
