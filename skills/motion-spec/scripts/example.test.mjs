import assert from "node:assert/strict"
import { once } from "node:events"
import { createServer } from "node:http"
import { createRequire } from "node:module"
import { after, before, test } from "node:test"
import { renderExample } from "./build.mjs"

const requireFrontend = createRequire(new URL("../../../frontend/package.json", import.meta.url))
const { chromium, webkit, devices } = requireFrontend("@playwright/test")
let server
let origin

before(async () => {
  const html = await renderExample()
  server = createServer((_request, response) => {
    response.writeHead(200, { "Content-Type": "text/html; charset=utf-8" })
    response.end(html)
  })
  server.listen(0, "127.0.0.1")
  await once(server, "listening")
  origin = `http://127.0.0.1:${server.address().port}`
})

after(() => new Promise((resolve) => server.close(resolve)))

function observeTiming() {
  window.entrances = []
  window.reveals = []
  const animate = Element.prototype.animate
  Element.prototype.animate = function (...args) {
    const animation = animate.apply(this, args)
    window.entrances.push({
      surface: this.id,
      duration: animation.effect.getTiming().duration,
      easing: animation.effect.getTiming().easing,
      frames: animation.effect.getKeyframes(),
    })
    return animation
  }
  if (!document.startViewTransition) return
  const start = document.startViewTransition.bind(document)
  document.startViewTransition = (update) => {
    const transition = start(update)
    window.revealFinished = transition.finished
    transition.ready.then(
      () => {
        const style = getComputedStyle(document.documentElement, "::view-transition-new(root)")
        window.reveals.push({
          name: style.animationName,
          duration: style.animationDuration,
          easing: style.animationTimingFunction,
          originX: document.documentElement.style.getPropertyValue("--origin-x"),
          originY: document.documentElement.style.getPropertyValue("--origin-y"),
        })
      },
      () => {},
    )
    return transition
  }
}

function readTokens() {
  const probe = document.body.appendChild(document.createElement("span"))
  const css = getComputedStyle(probe)
  function duration(token) {
    probe.style.transitionDuration = `var(${token})`
    return Number.parseFloat(css.transitionDuration) * 1000
  }
  probe.style.transitionTimingFunction = "var(--ease-out)"
  const tokens = {
    page: duration("--dur-base"),
    theme: duration("--dur-panel"),
    locale: duration("--dur-fast"),
    easing: css.transitionTimingFunction,
    rise: css.getPropertyValue("--shift-rise").trim(),
  }
  probe.remove()
  return tokens
}

for (const [label, engine, options] of [
  ["desktop Chromium", chromium, { viewport: { width: 1440, height: 900 } }],
  ["emulated iPhone WebKit", webkit, devices["iPhone 13"]],
]) {
  test(label, async (t) => {
    const browser = await engine.launch()
    t.after(() => browser.close())
    async function visit(t, hash = "", settings = {}, setup) {
      const page = await browser.newPage({ ...options, ...settings })
      const errors = []
      page.on("pageerror", (error) => errors.push(error.message))
      t.after(async () => {
        await page.close()
        assert.deepEqual(errors, [])
      })
      await page.addInitScript(observeTiming)
      if (setup) await page.addInitScript(setup)
      await page.goto(`${origin}/${hash}`)
      return page
    }
    function activate(locator) {
      return options.hasTouch ? locator.tap() : locator.click()
    }

    await t.test(
      "navigation and language use the token timelines and retain the note",
      async (t) => {
        const page = await visit(t)
        assert.equal(await page.evaluate(() => window.entrances.length), 0)
        await activate(page.locator(".event"))
        assert.equal(new URL(page.url()).hash, "#demo")
        assert.equal(await page.evaluate(() => document.activeElement.tagName), "H1")
        await page.locator("#note").fill("Meet after judging")
        await activate(page.locator("#locale"))
        assert.equal(await page.title(), "Product demonstration | Interface motion")
        assert.equal(await page.locator("html").getAttribute("lang"), "en")
        assert.match(await page.locator("#time").textContent(), /2:30/)
        assert.equal(await page.locator("#note").inputValue(), "Meet after judging")
        const [route, locale] = await page.evaluate(() => window.entrances)
        const tokens = await page.evaluate(readTokens)
        assert.equal(route.surface, "reading")
        assert.equal(route.duration, tokens.page)
        assert.equal(route.easing.replaceAll(" ", ""), tokens.easing.replaceAll(" ", ""))
        assert.equal(route.frames[0].opacity, "0")
        assert.ok(route.frames[0].transform.includes(tokens.rise))
        assert.equal(locale.duration, tokens.locale)
        assert.equal(Number(locale.frames[0].opacity), 0.72)
        assert.equal(locale.frames[1].opacity, "1")
        await page.goBack()
        await page.locator("#agenda h1").waitFor()
        await page.goForward()
        await page.locator("#demo h1").waitFor()
        assert.equal(await page.locator("#note").inputValue(), "Meet after judging")
        assert.equal(await page.evaluate(() => window.entrances.length), 2)
        await page.reload()
        assert.equal(await page.title(), "Product demonstration | Interface motion")
      },
    )

    await t.test("theme reveal follows the button and an interrupted choice wins", async (t) => {
      const page = await visit(t)
      const button = page.locator("#theme")
      const box = await button.boundingBox()
      const supported = await page.evaluate(() => Boolean(document.startViewTransition))
      await activate(button)
      await page.waitForFunction(() => document.documentElement.dataset.theme === "dark")
      await page.evaluate(() => window.revealFinished)
      if (supported) {
        const [reveal] = await page.evaluate(() => window.reveals)
        const tokens = await page.evaluate(readTokens)
        assert.equal(reveal.name, "reveal-theme")
        assert.equal(Number.parseFloat(reveal.duration) * 1000, tokens.theme)
        assert.equal(reveal.easing, tokens.easing)
        assert.ok(Math.abs(Number.parseFloat(reveal.originX) - (box.x + box.width / 2)) < 1)
        assert.ok(Math.abs(Number.parseFloat(reveal.originY) - (box.y + box.height / 2)) < 1)
      }
      await button.evaluate((control) => {
        for (let i = 0; i < 3; i++) control.dispatchEvent(new MouseEvent("click", { detail: 1 }))
      })
      await page.evaluate(() => window.revealFinished)
      assert.equal(await page.locator("html").getAttribute("data-theme"), "light")
      await page.reload()
      assert.equal(await page.locator("html").getAttribute("data-theme"), "light")
    })

    await t.test(
      "the specimen uses candidate tokens and cancels motion when the preference changes",
      async (t) => {
        const page = await visit(t)
        await page.addStyleTag({
          content: ":root { --dur-base: 9s; --dur-fast: 310ms; --shift-rise: 3px; }",
        })
        await activate(page.locator(".event"))
        const route = await page.evaluate(() => window.entrances[0])
        assert.equal(route.duration, 9000)
        assert.match(route.frames[0].transform, /3px/)
        assert.match(await page.locator('[data-duration="--dur-fast"]').textContent(), /^310 /)
        await page.emulateMedia({ reducedMotion: "reduce" })
        await page.waitForFunction(
          () => document.querySelector("#reading").getAnimations().length === 0,
        )
        assert.match(await page.locator('[data-duration="--dur-base"]').textContent(), /^0 /)
        assert.equal(new URL(page.url()).hash, "#demo")
      },
    )

    await t.test(
      "the system theme applies immediately until the user chooses a palette",
      async (t) => {
        const page = await visit(t, "", { colorScheme: "dark" })
        const palette = () => page.locator("html").getAttribute("data-theme")
        assert.equal(await palette(), "dark")
        await page.emulateMedia({ colorScheme: "light" })
        await page.waitForFunction(() => document.documentElement.dataset.theme === "light")
        await page.locator("#theme").press("Enter")
        await page.emulateMedia({ colorScheme: "dark" })
        await page.emulateMedia({ colorScheme: "light" })
        await page.reload()
        assert.equal(await palette(), "dark")
        assert.deepEqual(await page.evaluate(() => window.reveals), [])
      },
    )

    await t.test("reduced motion, keyboard and unsupported APIs commit immediately", async (t) => {
      const page = await visit(t, "#demo", { reducedMotion: "reduce" })
      await activate(page.locator("#theme"))
      await activate(page.locator("#locale"))
      assert.deepEqual(await page.locator("dd").allTextContents(), ["0 ms", "0 ms", "0 ms"])
      assert.equal(await page.locator("html").getAttribute("data-theme"), "dark")
      await page.emulateMedia({ reducedMotion: "no-preference" })
      await page.locator("#demo a").press("Enter")
      assert.equal(new URL(page.url()).hash, "#agenda")
      await page.locator("#theme").press("Enter")
      await page.locator("#locale").press("Enter")
      assert.equal(await page.locator("html").getAttribute("lang"), "ru")
      assert.equal(await page.locator("html").getAttribute("data-theme"), "light")
      assert.deepEqual(
        await page.evaluate(() => [window.entrances.length, window.reveals.length]),
        [0, 0],
      )
      const fallback = await visit(t, "", {}, () => {
        Object.defineProperty(document, "startViewTransition", { value: undefined })
      })
      await activate(fallback.locator("#theme"))
      assert.equal(await fallback.locator("html").getAttribute("data-theme"), "dark")
      assert.match(await fallback.locator('[data-duration="--dur-panel"]').textContent(), /^0 /)
    })
  })
}
