const root = document.documentElement
const systemTheme = matchMedia("(prefers-color-scheme: dark)")

function preference(key, value) {
  try {
    if (value !== undefined) localStorage.setItem(`motion-example-${key}`, value)
    return localStorage.getItem(`motion-example-${key}`)
  } catch {
    return null
  }
}

let chosenTheme = preference("theme")
function hasChosenTheme() {
  return chosenTheme === "dark" || chosenTheme === "light"
}

function currentTheme() {
  if (hasChosenTheme()) return chosenTheme
  return systemTheme.matches ? "dark" : "light"
}

function chooseNextTheme() {
  chosenTheme = currentTheme() === "light" ? "dark" : "light"
  preference("theme", chosenTheme)
}

root.dataset.theme = currentTheme()
root.lang = preference("locale") === "en" ? "en" : "ru"

document.addEventListener("DOMContentLoaded", () => {
  const reading = document.querySelector("#reading")
  const themeButton = document.querySelector("#theme")
  const localeButton = document.querySelector("#locale")
  const reduced = matchMedia("(prefers-reduced-motion: reduce)")
  const copy = {
    ru: {
      brand: "День защиты",
      preferences: "Настройки",
      agenda: "Программа",
      demo: "Демонстрация продукта",
      back: "В программу",
      note: "Заметка к выступлению",
      timings: "Длительности переходов",
      pageEffect: "Появление страницы",
      themeEffect: "Раскрытие новой темы",
      localeEffect: "Смена языка текста",
      dark: "Тёмная тема",
      light: "Светлая тема",
      locale: "English",
      unit: "мс",
      reduced: "В системе включено уменьшение движения. Изменения применяются сразу.",
      instant: "Смена темы применяется сразу в этом браузере.",
      title: "Движение интерфейса",
    },
    en: {
      brand: "Demo day",
      preferences: "Preferences",
      agenda: "Schedule",
      demo: "Product demonstration",
      back: "Back to schedule",
      note: "Speaker note",
      timings: "Transition timings",
      pageEffect: "Page entrance",
      themeEffect: "Theme reveal",
      localeEffect: "Language change",
      dark: "Dark theme",
      light: "Light theme",
      locale: "Русский",
      unit: "ms",
      reduced: "System reduced motion is on. Changes apply immediately.",
      instant: "Theme changes apply immediately in this browser.",
      title: "Interface motion",
    },
  }
  let activeTheme
  let contentAnimation
  let section = location.hash === "#demo" ? "demo" : "agenda"

  function token(name) {
    return getComputedStyle(root).getPropertyValue(name).trim()
  }

  function milliseconds(name) {
    const value = token(name)
    return Number.parseFloat(value) * (value.endsWith("ms") ? 1 : 1000)
  }

  function showTimings() {
    const words = copy[root.lang]
    const instantTheme = typeof document.startViewTransition !== "function"
    for (const cell of document.querySelectorAll("[data-duration]")) {
      const instant =
        reduced.matches ||
        (cell.dataset.duration === "--dur-panel"
          ? instantTheme
          : typeof reading.animate !== "function")
      const duration = instant ? 0 : milliseconds(cell.dataset.duration)
      cell.textContent = `${duration} ${words.unit}`
    }
    document.querySelector("#motion-mode").textContent = reduced.matches
      ? words.reduced
      : instantTheme
        ? words.instant
        : ""
  }

  function render() {
    const words = copy[root.lang]
    for (const item of document.querySelectorAll("[data-copy]"))
      item.textContent = words[item.dataset.copy]
    document.querySelector("[data-label]").setAttribute("aria-label", words.preferences)
    document.querySelector("#agenda").hidden = section !== "agenda"
    document.querySelector("#demo").hidden = section !== "demo"
    document.querySelector("#time").textContent = new Intl.DateTimeFormat(root.lang, {
      hour: "numeric",
      minute: "2-digit",
      timeZone: "UTC",
    }).format(Date.UTC(2026, 0, 1, 14, 30))
    themeButton.textContent = root.dataset.theme === "light" ? words.dark : words.light
    localeButton.textContent = words.locale
    document.title = `${words[section]} | ${words.title}`
    showTimings()
  }

  function cancelEffects() {
    contentAnimation?.cancel()
    activeTheme?.skipTransition()
  }

  function enter(kind, pointer) {
    if (!pointer || reduced.matches || typeof reading.animate !== "function") return
    const route = kind === "page"
    const from = route
      ? { opacity: 0, transform: `translateY(${token("--shift-rise")})` }
      : { opacity: 0.72 }
    const to = route ? { opacity: 1, transform: "translateY(0)" } : { opacity: 1 }
    contentAnimation = reading.animate([from, to], {
      duration: milliseconds(route ? "--dur-base" : "--dur-fast"),
      easing: token("--ease-out"),
    })
  }

  function navigate(next, pointer) {
    if (section === next) return
    cancelEffects()
    section = next
    render()
    document.querySelector(`#${section} h1`).focus({ preventScroll: true })
    enter("page", pointer)
  }

  reading.addEventListener("click", (event) => {
    const link = event.target.closest("a[href^='#']")
    if (
      !link ||
      event.button !== 0 ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      event.altKey
    )
      return
    event.preventDefault()
    if (location.hash !== link.hash) history.pushState(null, "", link.hash)
    navigate(link.hash.slice(1), event.detail > 0)
  })
  window.addEventListener("hashchange", () =>
    navigate(location.hash === "#demo" ? "demo" : "agenda", false),
  )

  localeButton.addEventListener("click", (event) => {
    cancelEffects()
    root.lang = root.lang === "ru" ? "en" : "ru"
    preference("locale", root.lang)
    render()
    enter("locale", event.detail > 0)
  })

  themeButton.addEventListener("click", (event) => {
    cancelEffects()
    chooseNextTheme()
    const apply = () => {
      root.dataset.theme = currentTheme()
      render()
    }
    if (!event.detail || reduced.matches || typeof document.startViewTransition !== "function") {
      apply()
      return
    }
    const box = themeButton.getBoundingClientRect()
    root.style.setProperty("--origin-x", `${box.left + box.width / 2}px`)
    root.style.setProperty("--origin-y", `${box.top + box.height / 2}px`)
    const transition = document.startViewTransition(apply)
    activeTheme = transition
    transition.ready.catch(() => {})
    transition.finished.finally(() => {
      if (activeTheme === transition) activeTheme = undefined
    })
  })
  reduced.addEventListener("change", () => {
    cancelEffects()
    showTimings()
  })
  systemTheme.addEventListener("change", () => {
    if (hasChosenTheme()) return
    cancelEffects()
    root.dataset.theme = currentTheme()
    render()
  })
  render()
})
