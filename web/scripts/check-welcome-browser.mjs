import assert from "node:assert/strict";
import { checkBrowserTarget } from "./browser-target.mjs";
import fs from "node:fs";
import path from "node:path";

const app = new URL(process.argv[2] ?? "http://localhost:3201");
const debug = new URL(process.argv[3] ?? "http://localhost:9359");
const output = process.argv[4] ?? path.join(process.env.PUBLIC, "Documents", "Wondershare", "CreatorTemp");
checkBrowserTarget(app, debug);
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

async function inTab(work) {
  const { id, webSocketDebuggerUrl } = await (await fetch(new URL("/json/new?about:blank", debug), { method: "PUT" })).json();
  const socket = new WebSocket(webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener("open", resolve, { once: true });
    socket.addEventListener("error", reject, { once: true });
  });

  let sequence = 0;
  const pending = new Map();
  const frames = [];
  function command(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = ++sequence;
      pending.set(id, { resolve, reject });
      socket.send(JSON.stringify({ id, method, params }));
    });
  }
  socket.addEventListener("message", ({ data }) => {
    const message = JSON.parse(data);
    if (message.id) {
      const request = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) request.reject(Error(message.error.message));
      else request.resolve(message.result);
    }
    if (message.method === "Page.screencastFrame") {
      frames.push({ jpeg: message.params.data, time: message.params.metadata.timestamp * 1000 });
      void command("Page.screencastFrameAck", { sessionId: message.params.sessionId });
    }
  });

  async function evaluate(expression) {
    const { result, exceptionDetails } = await command("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (exceptionDetails) throw Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    return result.value;
  }

  async function until(expression, label) {
    const deadline = Date.now() + 8000;
    while (Date.now() < deadline) {
      const result = await evaluate(expression);
      if (result) return result;
      await pause(30);
    }
    assert.fail(label);
  }

  try {
    await command("Page.enable");
    await command("Page.bringToFront");
    await command("Network.enable");
    await command("Network.setCacheDisabled", { cacheDisabled: true });
    await work({ command, evaluate, until, frames });
  } finally {
    socket.close();
    await fetch(new URL("/json/close/" + id, debug));
  }
}

function observeFlight() {
  const hats = [];
  window.welcomeReport = { hats, started: 0, ended: 0, brand: false, overlap: false };
  const report = window.welcomeReport;
  function tick() {
    const dialog = document.querySelector(".capverse-entry-layer[open]");
    if (dialog) {
      report.started ||= performance.now();
      report.brand ||= Number(getComputedStyle(dialog.querySelector(".capverse-entry-brand")).opacity) > .9;
      const canvas = document.createElement("canvas");
      const boxes = [];
      for (const [i, tile] of [...dialog.querySelectorAll("[data-welcome-tile]")].entries()) {
        const image = tile.querySelector("img");
        const style = getComputedStyle(tile);
        if (!image.naturalWidth || style.visibility !== "visible") continue;
        if (!hats[i]) {
          canvas.width = 48;
          canvas.height = 48;
          const context = canvas.getContext("2d");
          context.clearRect(0, 0, 48, 48);
          context.drawImage(image, 0, 0, 48, 48);
          const rgba = context.getImageData(0, 0, 48, 48).data;
          const alpha = rgba.filter((_, index) => index % 4 === 3);
          hats[i] = {
            left: false, full: false, right: false, verticalClip: false,
            alphaMin: Math.min(...alpha), alphaMax: Math.max(...alpha),
            unboxed: style.backgroundColor === "rgba(0, 0, 0, 0)" && style.borderTopWidth === "0px"
              && style.overflow === "visible" && getComputedStyle(image).objectFit === "contain",
          };
        }
        const check = hats[i];
        const box = image.getBoundingClientRect();
        check.left ||= box.left < 0 && !check.full;
        check.full ||= box.left >= 0 && box.right <= innerWidth && box.top >= 0 && box.bottom <= innerHeight;
        check.right ||= check.full && box.left >= innerWidth;
        if (box.right > 0 && box.left < innerWidth) {
          check.verticalClip ||= box.top < 0 || box.bottom > innerHeight;
          boxes.push(box);
        }
      }
      for (const [i, a] of boxes.entries()) {
        report.overlap ||= boxes.slice(i + 1).some(b => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2
          && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2);
      }
    } else if (report.started) {
      report.ended = performance.now();
      return;
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

async function checkFlight(width, height, label) {
  let recording;
  await inTab(async ({ command, until, evaluate, frames }) => {
    await command("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 500 });
    await command("Page.addScriptToEvaluateOnNewDocument", { source: "(" + observeFlight.toString() + ")()" });
    await command("Page.startScreencast", { format: "jpeg", quality: 82, maxWidth: width, maxHeight: height });
    await command("Page.navigate", { url: app.href });
    const mode = await until('document.querySelector("[data-capverse-welcome]")?.dataset.active', "Welcome did not start");
    assert.equal(mode, "ribbon", "Welcome showed the fallback before its images decoded");
    const tiles = await evaluate('[...document.querySelectorAll("[data-welcome-tile]")].map(tile => ({ loaded: tile.querySelector("img").naturalWidth > 0, animated: tile.getAnimations().length > 0 }))');
    if (width >= 500) {
      await command("Input.dispatchMouseEvent", { type: "mouseMoved", x: width - 50, y: 120 });
      await until('parseFloat(document.querySelector(".capverse-entry-layer").style.getPropertyValue("--entry-x")) > 0', "Pointer parallax did not respond");
    }
    const result = await until("window.welcomeReport?.ended && window.welcomeReport", "Intro did not finish");
    await command("Page.stopScreencast");
    assert.equal(result.hats.filter(Boolean).length, 6, `${label}: incomplete ribbon ${JSON.stringify({ tiles, observed: result.hats.map(Boolean) })}`);
    for (const [i, hat] of result.hats.entries()) {
      const { alphaMin, alphaMax, ...geometry } = hat;
      assert.deepEqual(geometry, { left: true, full: true, right: true, verticalClip: false, unboxed: true }, label + " hat " + (i + 1));
      assert.ok(alphaMin <= 2 && alphaMax >= 253, label + " hat " + (i + 1) + " alpha range " + alphaMin + "–" + alphaMax);
    }
    assert.equal(result.overlap, false, label + " hats collided");
    assert.equal(result.brand, true, label + " wordmark missing");
    assert.ok(result.ended - result.started >= 4200 && result.ended - result.started <= 5050, label + " intro duration changed");
    assert.equal(await evaluate('document.activeElement.id'), "contenido");
    const start = await evaluate("performance.timeOrigin + window.welcomeReport.started");
    recording = frames.filter(frame => frame.time >= start && frame.time <= start + 4775)
      .map(frame => ({ ...frame, time: frame.time - start }));
    assert.ok(recording.length >= 20, "Not enough visual frames");
    for (const [phase, time] of Object.entries({ entrada: 620, cruce: 1510, salida: 2460, marca: 3810 })) {
      const frame = recording.reduce((closest, item) => Math.abs(item.time - time) < Math.abs(closest.time - time) ? item : closest);
      fs.writeFileSync(path.join(output, "capverse-intro-" + label + "-" + phase + ".jpg"), Buffer.from(frame.jpeg, "base64"));
    }
    console.log(label + ": 6 transparent silhouettes entered from left, crossed fully, and exited right without vertical clipping or overlap.");
  });
  return recording;
}

async function checkControls() {
  for (const action of ["skip", "escape", "fallback", "reduce"]) {
    await inTab(async ({ command, evaluate, until }) => {
      await command("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
      if (action === "fallback") await command("Network.setBlockedURLs", { urls: ["*/editorial/coverflow/urban-*.webp"] });
      if (action === "reduce") await command("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
      await command("Page.navigate", { url: app.href });
      if (action === "reduce") {
        await until('document.readyState === "complete"', "Reduced motion page failed to load");
        await pause(1900);
        assert.equal(await evaluate('!!document.querySelector(".capverse-entry-layer[open]")'), false);
        return;
      }
      await until(`document.querySelector("[data-capverse-welcome]")?.dataset.active === "${action === "fallback" ? "fallback" : "ribbon"}"`, action + " modal missing");
      if (action === "skip") await evaluate('document.querySelector("[data-welcome-skip]").click()');
      if (action === "escape") {
        await command("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
        await command("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
      }
      if (action === "fallback") assert.equal(await evaluate('getComputedStyle(document.querySelector(".capverse-entry-brand")).opacity'), "1");
      await until('!document.querySelector(".capverse-entry-layer[open]") && document.activeElement.id === "contenido"', action + " must return focus to home");
    });
  }
  console.log("Skip, Escape, decoded-image fallback and reduced motion passed.");
}

async function encodeVideo(frames) {
  await inTab(async ({ evaluate }) => {
    const base64 = await evaluate(`(async () => {
      const frames = ${JSON.stringify(frames)};
      const images = await Promise.all(frames.map(async ({ jpeg }) => {
        const image = new Image();
        image.src = "data:image/jpeg;base64," + jpeg;
        await image.decode();
        return image;
      }));
      const canvas = document.createElement("canvas");
      canvas.width = images[0].naturalWidth;
      canvas.height = images[0].naturalHeight;
      const context = canvas.getContext("2d");
      context.drawImage(images[0], 0, 0);
      const stream = canvas.captureStream(30);
      const recorder = new MediaRecorder(stream, { mimeType: "video/webm;codecs=vp8", videoBitsPerSecond: 4200000 });
      const chunks = [];
      recorder.ondataavailable = event => chunks.push(event.data);
      const stopped = new Promise(resolve => { recorder.onstop = resolve; });
      recorder.start();
      const start = performance.now();
      for (const [index, frame] of frames.entries()) {
        await new Promise(resolve => setTimeout(resolve, Math.max(0, start + frame.time - performance.now())));
        context.drawImage(images[index], 0, 0);
      }
      await new Promise(resolve => setTimeout(resolve, 110));
      recorder.stop();
      await stopped;
      stream.getTracks().forEach(track => track.stop());
      return await new Promise(resolve => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result.split(",")[1]);
        reader.readAsDataURL(new Blob(chunks, { type: "video/webm" }));
      });
    })()`);
    assert.ok(base64.length > 20000);
    fs.writeFileSync(path.join(output, "capverse-intro-escritorio.webm"), Buffer.from(base64, "base64"));
  });
}

const desktop = await checkFlight(1440, 900, "escritorio");
await checkFlight(390, 844, "movil");
await checkControls();
if (process.argv.includes("--video")) await encodeVideo(desktop);
