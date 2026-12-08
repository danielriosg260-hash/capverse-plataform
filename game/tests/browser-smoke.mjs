import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const port = 4174;
const origin = `http://127.0.0.1:${port}`;
const previewEntry = path.join(root, "node_modules", "vite", "bin", "vite.js");
const preview = spawn(process.execPath, [previewEntry, "preview", "--host", "127.0.0.1", "--port", String(port), "--strictPort", "--bypass-lock"], {
  cwd: root,
  stdio: "ignore",
  windowsHide: true,
});

let browser;
try {
  let serverReady = false;
  for (let attempt = 0; attempt < 40; attempt += 1) {
    try {
      const response = await fetch(origin);
      if (response.ok) {
        serverReady = true;
        break;
      }
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
  }
  assert.equal(serverReady, true, "Vite production preview did not start");

  const executablePath = process.env.CAP_DASH_CHROME_PATH ?? process.env.CHROME_PATH;
  if (executablePath) {
    browser = await chromium.launch({ executablePath, headless: true });
  } else {
    try {
      browser = await chromium.launch({ channel: "chrome", headless: true });
    } catch {
      browser = await chromium.launch({ headless: true });
    }
  }
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  await mkdir(path.join(root, "test-artifacts"), { recursive: true });
  const pageErrors = [];
  const consoleErrors = [];
  const externalRequests = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  page.on("request", (request) => {
    if (new URL(request.url()).origin !== origin) externalRequests.push(request.url());
  });

  await page.goto(origin, { waitUntil: "networkidle" });
  assert.equal((await page.title()).includes("CAPVERSE ARCADE"), true);
  await page.waitForFunction(() => window.__CAP_DASH_READY === true);
  await page.waitForSelector("#game-canvas canvas");
  assert.equal(await page.locator("#launch-screen").isVisible(), true);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, "mobile launch screen overflows horizontally");
  await page.screenshot({ path: path.join(root, "test-artifacts", "cap-dash-launch.png"), fullPage: true });

  await page.locator("#quality-select").selectOption("high");
  await page.waitForFunction(() => document.querySelector("#game-canvas canvas")?.width > 500);
  assert.equal(await page.locator("#game-canvas canvas").count(), 1, "manual quality changes must replace the Phaser instance cleanly");
  await page.locator("#quality-select").selectOption("auto");
  await page.waitForFunction(() => { const width = document.querySelector("#game-canvas canvas")?.width; return width > 400 && width < 500; });
  assert.equal(await page.locator("#game-canvas canvas").count(), 1, "returning to automatic quality must keep one canvas");

  await page.getByRole("button", { name: "JUGAR URBAN STREETS" }).click();
  await page.waitForFunction(() => window.__CAP_DASH__?.state()?.status === "running", null, { timeout: 15000 });
  assert.equal(await page.locator("canvas").count(), 1);
  assert.equal(await page.locator("canvas").evaluate((canvas) => canvas.width > 0 && canvas.height > 0), true);
  assert.equal(await page.locator("#game-hud").isVisible(), true);
  assert.equal(await page.locator("#touch-controls").isVisible(), true);
  const buttonActions = await page.evaluate(() => {
    const press = (name) => { document.querySelector(`[aria-label="${name}"]`).click(); return window.__CAP_DASH__?.state()?.action; };
    const jump = press("Saltar"), slide = press("Deslizarse"), dash = press("Usar dash");
    document.querySelector('[aria-label="Activar escudo"]').click();
    return { jump, slide, dash, shield: window.__CAP_DASH__?.state()?.inventory.shield };
  });
  assert.deepEqual(buttonActions, { jump: "jump", slide: "slide", dash: "dash", shield: 0 });
  const frameMs = await page.evaluate(() => new Promise((resolve) => {
    let last = 0;
    let count = 0;
    let total = 0;
    const sample = (timestamp) => {
      if (last > 0) total += timestamp - last;
      last = timestamp;
      count += 1;
      if (count === 61) resolve(total / 60);
      else requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  }));

  assert.equal(await page.locator("#mode-value").textContent(), "CAP RUN");
  assert.match(await page.locator("#resistance-value").textContent(), /^\d+%$/);

  await page.getByRole("button", { name: "Pausar partida" }).click();
  assert.equal(await page.evaluate(() => window.__CAP_DASH__?.state()?.status), "paused");
  assert.equal(await page.locator("#pause-screen").isVisible(), true);
  await page.screenshot({ path: path.join(root, "test-artifacts", "cap-dash-pause.png"), fullPage: true });
  await page.getByRole("button", { name: "VOLVER A LA CARRERA" }).click();
  assert.equal(await page.evaluate(() => window.__CAP_DASH__?.state()?.status), "running");

  // A lightweight browser pilot reacts to the real approaching hazards with the same public controls.
  await page.evaluate(() => {
    let handled = -1;
    window.__CAP_DASH_BOT = window.setInterval(() => {
      const state = window.__CAP_DASH__?.state();
      if (!state || state.status !== "running") return;
      if (state.resistance < 82 && state.inventory.repair > 0) { window.__CAP_DASH__?.action("repair"); return; }
      if (state.dirt > 70 && state.inventory.clean > 0) { window.__CAP_DASH__?.action("clean"); return; }
      const upcoming = state.obstacles.filter((item) => !item.cleared && item.distance >= state.distance && item.distance - state.distance < (state.mode === "cap-run" ? 9 : 16));
      if (state.mode === "cap-run") {
        const hazard = upcoming.find((item) => item.lane === 0 && item.distance - state.distance < 10);
        if (hazard && state.inventory.shield > 0) { window.__CAP_DASH__?.action("shield"); return; }
        if (hazard && hazard.id !== handled && state.actionTime < .16) {
          const action = hazard.kind === "low-gate" || hazard.kind === "laundry-line" ? "slide" : (state.dashCooldown <= .05 && hazard.distance - state.distance < 4 ? "dash" : "jump");
          handled = hazard.id; window.__CAP_DASH__?.action(action);
        }
      } else {
        const danger = upcoming.filter((item) => item.distance - state.distance < 9);
        const safe = [-1, 0, 1].find((lane) => !danger.some((item) => item.lane === lane));
        if (safe !== undefined && safe !== state.lane) window.__CAP_DASH__?.action(safe < state.lane ? "left" : "right");
        else if (safe === undefined) {
          const hazard = danger.find((item) => item.lane === state.lane);
          if (hazard && hazard.id !== handled) { handled = hazard.id; window.__CAP_DASH__?.action(hazard.kind === "low-gate" || hazard.kind === "laundry-line" ? "slide" : "jump"); }
        }
      }
    }, 35);
  });
  const pilotMonitor = setInterval(() => { void page.evaluate(() => { const s = window.__CAP_DASH__?.state(); return s ? `${s.status} ${Math.floor(s.distance)}m ${Math.round(s.resistance)}%` : "no state"; }).then((state) => console.log(`Browser pilot: ${state}`)); }, 10000);
  try { await page.waitForFunction(() => { const state = window.__CAP_DASH__?.state(); return state?.mode === "cap-rush" || state?.status === "over"; }, null, { timeout: 150000 }); }
  catch (error) { const state = await page.evaluate(() => window.__CAP_DASH__?.state()); throw new Error(`${error.message}; final browser state: ${JSON.stringify({ status: state?.status, distance: state?.distance, resistance: state?.resistance, obstacles: state?.obstacleHits })}`); }
  finally { clearInterval(pilotMonitor); }
  assert.equal(await page.evaluate(() => window.__CAP_DASH__?.state()?.status), "running", `browser pilot reached ${await page.evaluate(() => window.__CAP_DASH__?.state()?.distance)} m before stopping`);
  assert.equal(await page.evaluate(() => window.__CAP_DASH__?.state()?.stageId), "urban-rush");
  assert.equal(await page.locator("#mode-value").textContent(), "CAP RUSH");
  assert.ok(await page.evaluate(() => window.__CAP_DASH__?.state()?.distance >= 750));
  await page.evaluate(() => window.clearInterval(window.__CAP_DASH_BOT));
  await page.waitForFunction(() => window.__CAP_DASH__?.state()?.laneChangeCooldown === 0);
  const startingLane = await page.evaluate(() => window.__CAP_DASH__?.state()?.lane);
  const laneButton = startingLane === 1 ? "Carril izquierdo" : "Carril derecho";
  await page.getByRole("button", { name: laneButton }).click();
  assert.equal(await page.evaluate(() => window.__CAP_DASH__?.state()?.lane), startingLane === 1 ? 0 : Math.min(1, startingLane + 1));
  await page.waitForTimeout(500);
  assert.equal(await page.evaluate(() => window.__CAP_DASH__?.state()?.status), "running", "browser pilot should survive into CAP RUSH");

  await page.screenshot({ path: path.join(root, "test-artifacts", "cap-dash-mobile.png"), fullPage: true });
  assert.deepEqual(pageErrors, [], "browser page raised an exception");
  assert.deepEqual(consoleErrors, [], "browser console contained an error");
  assert.deepEqual(externalRequests, [], "the standalone game requested a non-local resource");

  const desktop = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const desktopErrors = [];
  desktop.on("pageerror", (error) => desktopErrors.push(error.message));
  await desktop.goto(origin, { waitUntil: "networkidle" });
  await desktop.getByRole("button", { name: "JUGAR URBAN STREETS" }).click();
  await desktop.waitForFunction(() => window.__CAP_DASH__?.state()?.status === "running", null, { timeout: 15000 });
  assert.equal(await desktop.locator("#touch-controls").isVisible(), false);
  assert.equal(await desktop.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, "desktop game overflows horizontally");
  await desktop.keyboard.press("ArrowRight");
  assert.equal(await desktop.evaluate(() => window.__CAP_DASH__?.state()?.lane), 0, "CAP RUN should stay in its side-scrolling lane");
  await desktop.screenshot({ path: path.join(root, "test-artifacts", "cap-dash-desktop.png"), fullPage: true });
  assert.deepEqual(desktopErrors, [], "desktop browser page raised an exception");
  await desktop.close();

  console.log(`Chrome production smoke: mobile CAP RUN-to-CAP RUSH browser pilot, both mode controls, power HUD, pause/resume, offline requests, and console passed (${frameMs.toFixed(1)} ms/frame).`);
  console.log("Screenshots: launch, pause, mobile CAP RUSH and desktop CAP RUN in test-artifacts/.");
  await context.close();
} finally {
  await browser?.close();
  preview.kill();
}
