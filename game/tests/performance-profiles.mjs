import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const port = 4175, origin = `http://127.0.0.1:${port}`;
const vite = path.join(root, "node_modules", "vite", "bin", "vite.js");
const server = spawn(process.execPath, [vite, "preview", "--host", "127.0.0.1", "--port", String(port), "--strictPort", "--bypass-lock"], { cwd: root, stdio: "ignore", windowsHide: true });
let browser;
try {
  for (let i = 0; i < 40; i++) { try { if ((await fetch(origin)).ok) break; } catch {} await new Promise((resolve) => setTimeout(resolve, 250)); }
  const executablePath = process.env.CAP_DASH_CHROME_PATH ?? process.env.CHROME_PATH;
  browser = executablePath ? await chromium.launch({ executablePath, headless: true }) : await chromium.launch({ channel: "chrome", headless: true });
  const results = [];
  for (const quality of ["low", "medium", "high"]) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    await context.addInitScript((selected) => localStorage.setItem("capdash:graphics-quality:v1", selected), quality);
    const page = await context.newPage(), errors = [], externalRequests = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("request", (request) => { if (new URL(request.url()).origin !== origin) externalRequests.push(request.url()); });
    await page.goto(origin, { waitUntil: "networkidle" });
    await page.waitForFunction(() => window.__CAP_DASH_READY && window.__CAP_DASH__?.state()?.status === "ready");
    await page.getByRole("button", { name: "JUGAR URBAN STREETS" }).click();
    await page.waitForFunction(() => window.__CAP_DASH__?.state()?.status === "running");
    const sample = await page.evaluate(() => new Promise((resolve) => {
      const frames = []; let previous = 0;
      const tick = (timestamp) => { if (previous) frames.push(timestamp - previous); previous = timestamp; if (frames.length < 90) requestAnimationFrame(tick); else {
        const ordered = [...frames].sort((a, b) => a - b), sum = frames.reduce((a, b) => a + b, 0);
        const canvas = document.querySelector("#game-canvas canvas"), gl = canvas?.getContext("webgl2") ?? canvas?.getContext("webgl");
        const ext = gl?.getExtension("WEBGL_debug_renderer_info"), state = window.__CAP_DASH__?.state();
        resolve({ meanMs: sum / frames.length, p95Ms: ordered[Math.floor(ordered.length * .95)], minMs: ordered[0], maxMs: ordered.at(-1), width: canvas?.width, height: canvas?.height, dpr: devicePixelRatio, elapsed: state?.elapsed, distance: state?.distance, simulatedSpeed: state?.speed, renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "unavailable", heap: performance.memory?.usedJSHeapSize ?? null });
      } }; requestAnimationFrame(tick);
    }));
    assert.deepEqual([sample.width, sample.height], quality === "low" ? [640, 360] : quality === "medium" ? [960, 540] : [1280, 720]);
    assert.ok(sample.elapsed > 1, `${quality} simulation must advance while rendering`);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await page.keyboard.press("F3");
    await page.waitForFunction(() => !document.querySelector("#diagnostics-panel")?.hidden);
    assert.match(await page.locator("#diagnostics-values").innerText(), /Renderer/);
    const populations = [];
    for (let run = 0; run < 3; run += 1) {
      await page.evaluate(() => window.__CAP_DASH__?.action("retry"));
      await page.waitForFunction(() => window.__CAP_DASH__?.state()?.status === "running" && window.__CAP_DASH__?.state()?.elapsed > .25);
      await page.waitForTimeout(300);
      const metricsText = await page.locator("#diagnostics-values").innerText();
      populations.push(metricsText.match(/Calidad · objetos · partículas\s*\n([^\n]+)/)?.[1] ?? "missing");
    }
    assert.notEqual(populations[0], "missing", "F3 must report the scene object pool");
    assert.equal(new Set(populations).size, 1, "consecutive retries must reuse a stable Phaser display list");
    assert.deepEqual(errors, []);
    assert.deepEqual(externalRequests, [], "the standalone production build must use local resources only");
    results.push({ quality, ...sample, retryDisplayList: populations[0] });
    await context.close();
  }
  console.log(JSON.stringify(results, null, 2));
} finally { await browser?.close(); server.kill(); }
