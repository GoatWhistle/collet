import assert from "node:assert/strict"
import { execFile } from "node:child_process"
import { mkdtemp, readFile, rm } from "node:fs/promises"
import { createServer } from "node:http"
import { tmpdir } from "node:os"
import { join } from "node:path"
import test from "node:test"
import { fileURLToPath } from "node:url"
import { promisify } from "node:util"

const frontend = fileURLToPath(new URL("../../frontend/", import.meta.url))
const script = fileURLToPath(new URL("./phone-audit.mjs", import.meta.url))
const execute = promisify(execFile)
const audit = (args) => execute(process.execPath, [script, ...args], { cwd: frontend })

test("reject an unknown device before opening a browser", async () => {
  await assert.rejects(audit(["--devices", "smal"]), /Unknown device "smal"/)
})

test("record each audited route and fail on broken mobile layouts or responses", async (t) => {
  const out = await mkdtemp(join(tmpdir(), "phone-audit-"))
  t.after(() => rm(out, { recursive: true, force: true }))
  const server = createServer((req, res) => {
    const locked = req.url === "/locked" ? ",user-scalable=no" : ""
    const content = req.url === "/wide" ? '<div style="width:900px">Timeline</div>' : ""
    res.writeHead(req.url === "/absent" ? 404 : 200, { "Content-Type": "text/html" })
    res.end(`<!doctype html><html lang="en"><title>Schedule</title>
      <meta name="viewport" content="width=device-width,initial-scale=1${locked}">
      <main><h1>Schedule</h1>${content}</main></html>`)
  })
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve))
  t.after(() => new Promise((resolve) => server.close(resolve)))
  const base = `http://127.0.0.1:${server.address().port}`
  await assert.rejects(audit(["--base", base, "--routes", "root,wide,locked,absent", "--ready",
    "main h1", "--devices", "small", "--scale", "1", "--out", out]), { code: 1 })
  const [clean, wide, locked, missing] = JSON.parse(await readFile(join(out, "report.json"), "utf8"))
  assert.equal(clean.failed, false)
  assert.equal(wide.width, 360)
  assert.ok(wide.failed && wide.scrollWidth > wide.width)
  assert.ok(locked.failed && locked.pageErrors.some((msg) => msg.includes("zoom")))
  assert.ok(missing.failed && missing.status === 404)
})
