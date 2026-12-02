import assert from "node:assert/strict";

const app = new URL(process.argv[2] ?? "http://localhost:3171");
const debug = new URL(process.argv[3] ?? "http://localhost:9352");
assert(["localhost", "127.0.0.1"].includes(app.hostname));
assert(["localhost", "127.0.0.1"].includes(debug.hostname));

const legacy = await fetch(new URL("/colecciones", app), { redirect: "manual" });
assert.equal(legacy.status, 308);
assert.equal(legacy.headers.get("location"), "/catalogo#colecciones-catalogo");
const retiredComparison = await fetch(new URL("/comparar", app), { redirect: "manual" });
assert.equal(retiredComparison.status, 308);
assert.equal(retiredComparison.headers.get("location"), "/catalogo");

const target = await (await fetch(new URL("/json/new?about:blank", debug), { method: "PUT" })).json();
const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener("open", resolve, { once: true });
  socket.addEventListener("error", reject, { once: true });
});

let sequence = 0;
const pending = new Map();
socket.addEventListener("message", ({ data }) => {
  const message = JSON.parse(data);
  const callback = pending.get(message.id);
  if (!callback) return;
  pending.delete(message.id);
  callback(message);
});

function command(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++sequence;
    pending.set(id, ({ result, error }) => error ? reject(new Error(error.message)) : resolve(result));
    socket.send(JSON.stringify({ method, params, id }));
  });
}

async function evaluate(expression) {
  const response = await command("Runtime.evaluate", { expression, returnByValue: true });
  return response.result.value;
}

async function until(expression, label) {
  const deadline = Date.now() + 8000;
  while (Date.now() < deadline) {
    if (await evaluate(expression)) return;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  assert.fail(label);
}

try {
  await command("Page.bringToFront");
  await command("Network.enable");
  await command("Network.setCacheDisabled", { cacheDisabled: true });
  await command("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: false });
  await command("Page.navigate", { url: new URL("/", app).href });
  await until(`[...document.querySelectorAll("dialog[open] [data-welcome-tile] img")].some(img => {
    const box = img.getBoundingClientRect();
    return img.naturalWidth > 0 && box.width > 0 && box.right > 0 && box.left < innerWidth
      && box.bottom > 0 && box.top < innerHeight
      && img.parentElement.getAnimations().some(animation => animation.playState === "running");
  })`, "A decoded photo should enter the viewport during the ribbon");
  await evaluate('document.querySelector("[data-welcome-skip]").click()');
  await until('!document.querySelector("dialog[open]") && !!document.querySelector("main h1")', "Skip must return to Home");

  async function seekFlight(progress) {
    await evaluate(`(() => {
      const scene = document.querySelector(".identity-campaign").getBoundingClientRect();
      window.scrollTo({ top: scrollY + scene.top - innerHeight + scene.height * ${progress}, behavior: "instant" });
    })()`);
  }
  const flight = `(() => {
    const stage = document.querySelector(".identity-flight-stage");
    const box = stage.getBoundingClientRect();
    return [...stage.querySelectorAll("[data-flight]")].map(cap => {
      const frame = cap.getBoundingClientRect();
      return { x: (frame.left + frame.right) / 2 - box.left, width: box.width, decoded: cap.querySelector("img").naturalWidth > 0 };
    });
  })()`;
  await seekFlight(.48);
  await until(`document.querySelector('[data-flight-active="true"]') &&
    (${flight}).every(cap => cap.decoded && cap.x > 0 && cap.x < cap.width)`, "Three decoded caps should cross the mobile stage");
  const middle = await evaluate(flight);
  await seekFlight(.99);
  await until(`(${flight}).every(cap => cap.x > cap.width)`, "Caps should exit to the right");
  await seekFlight(.48);
  const midpoint = JSON.stringify(middle.map(({ x }) => x));
  await until(`(${flight}).every((cap, i) => Math.abs(cap.x - ${midpoint}[i]) < 5)`, "Reversing scroll should restore the caps' positions");

  const stored = {
    "capverse:comparar": '["urban-001"]',
    "capverse:favoritos": '["urban-001"]',
    "capverse:carrito": '{"urban-noir":2}',
    "capverse:regression-other": "keep",
  };
  await evaluate(`Object.entries(${JSON.stringify(stored)}).forEach(([key, value]) => localStorage.setItem(key, value))`);
  await command("Network.setBlockedURLs", { urls: ["*coverflow*"] });
  await command("Page.reload", { ignoreCache: true });
  await until(`(() => {
    const gate = document.querySelector('[data-active="fallback"]');
    const brand = gate?.querySelector(".capverse-entry-brand");
    return !!gate?.querySelector("dialog[open]") && !!brand && Number(getComputedStyle(brand).opacity) > .9;
  })()`, "A visible brand fallback should replace unavailable photos");
  await until('!document.querySelector("dialog[open]") && !!document.querySelector("main h1")', "Fallback must close automatically");

  await until('localStorage.getItem("capverse:comparar") === null', "The retired key should be removed");
  for (const key of ["capverse:favoritos", "capverse:carrito", "capverse:regression-other"]) {
    assert.equal(await evaluate(`localStorage.getItem(${JSON.stringify(key)})`), stored[key]);
  }
  assert.equal(await evaluate(`!!document.querySelector('a[href="/comparar"]')`), false);

  await command("Network.setBlockedURLs", { urls: [] });
  await command("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  await command("Page.navigate", { url: new URL("/catalogo#colecciones-catalogo", app).href });
  await until('location.pathname === "/catalogo" && !!document.querySelector("#colecciones-catalogo a")', "Catalogue filters should render");
  assert.equal(await evaluate('!!document.querySelector("header a[href=\'/colecciones\']")'), false);
  await evaluate('document.querySelectorAll("#colecciones-catalogo a")[1].click()');
  await until('new URLSearchParams(location.search).has("coleccion") && document.querySelectorAll(".catalog-card").length > 0', "Collection filter should show products");
  console.log("Verified mobile ribbon, flight and reversal, image fallback, redirects, collection filter, and targeted storage cleanup.");
} finally {
  socket.close();
  await fetch(new URL("/json/close/" + target.id, debug));
}
