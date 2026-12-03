import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { checkBrowserTarget } from "./browser-target.mjs";

const app = new URL(process.argv[2] ?? "http://localhost:3202");
const debug = new URL(process.argv[3] ?? "http://localhost:9360");
const closingOnly = process.argv.includes("--cierre");
const viewerOnly = process.argv.includes("--visor");
const studioOnly = process.argv.includes("--3d");
const pricesOnly = process.argv.includes("--precios");
const output = process.argv.slice(4).find(arg => !arg.startsWith("--")) ?? path.join(process.env.PUBLIC, "Documents", "Wondershare", "CreatorTemp");
checkBrowserTarget(app, debug);
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const catalogue = viewerOnly ? null : await (await fetch(new URL("/api/catalogue", app))).json();
if (!viewerOnly) {
  assert.equal(catalogue.source, "remote", "Run against the real read-only catalogue");
  assert.equal(catalogue.products.length, 6);
}

async function inTab(width, height, work) {
  const target = await (await fetch(new URL("/json/new?about:blank", debug), { method: "PUT" })).json();
  const socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  const pending = new Map();
  let sequence = 0;
  let exceptions = 0;
  const network = [];
  let stockFixture = null;
  function call(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = ++sequence;
      pending.set(id, { resolve, reject });
      socket.send(JSON.stringify({ id, method, params }));
    });
  }
  socket.onmessage = ({ data }) => {
    const event = JSON.parse(data);
    const entry = pending.get(event.id);
    if (entry) {
      pending.delete(event.id);
      if (event.error) entry.reject(Error(event.error.message));
      else entry.resolve(event.result);
    }
    if (event.method === "Runtime.exceptionThrown") { exceptions++; console.log("Browser exception", event.params.exceptionDetails.text); }
    if (event.method === "Network.responseReceived" && event.params.response.status >= 400) {
      const { url, status } = event.params.response;
      network.push({ path: new URL(url).pathname, status });
    }
    if (event.method === "Network.loadingFailed" && !event.params.canceled) {
      network.push({ type: event.params.type, error: event.params.errorText });
    }
    if (event.method === "Log.entryAdded" && event.params.entry.level === "error") {
      network.push({ source: event.params.entry.source, error: event.params.entry.text });
    }
    if (event.method === "Fetch.requestPaused") void call("Fetch.fulfillRequest", {
      requestId: event.params.requestId, responseCode: 200,
      responseHeaders: [{ name: "Content-Type", value: "application/json" }],
      body: Buffer.from(JSON.stringify(stockFixture)).toString("base64"),
    });
  };

  async function evaluate(expression) {
    const { result, exceptionDetails } = await call("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (exceptionDetails) throw Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    return result.value;
  }
  async function until(expression, label) {
    const deadline = Date.now() + 10000;
    do {
      const value = await evaluate(expression);
      if (value) return value;
      await pause(45);
    } while (Date.now() < deadline);
    assert.fail(label);
  }
  async function go(route) {
    await call("Page.navigate", { url: new URL(route, app).href });
    await until(`location.pathname === ${JSON.stringify(new URL(route, app).pathname)} && document.readyState === "complete" && !!document.querySelector("main h1")`, "Page unavailable: " + route);
  }
  async function click(selector) {
    await until(`!!document.querySelector(${JSON.stringify(selector)})`, "Missing: " + selector);
    await until(`(() => { const el = document.querySelector(${JSON.stringify(selector)});
      if (!el || !el.matches("button, .catalog-card-link")) return !!el;
      const target = el.matches("button[type=submit]") ? el.form : el;
      return target && Object.keys(target).some(key => key.startsWith("__reactProps")
        && typeof target[key]?.[target === el ? "onClick" : "onSubmit"] === "function");
    })()`, "Control not hydrated: " + selector);
    await evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
  }
  async function screenshot(name) {
    await pause(540);
    assert.ok(await evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), name + " overflows horizontally");
    const { data } = await call("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(path.join(output, "capverse-polish-" + name + ".png"), Buffer.from(data, "base64"));
  }
  async function stock(data) {
    stockFixture = data;
    await call("Fetch.enable", { patterns: [{ urlPattern: app.origin + "/api/catalogue" }] });
  }
  try {
    await call("Page.enable");
    await call("Page.bringToFront");
    await call("Runtime.enable");
    await call("Network.enable");
    await call("Log.enable");
    await call("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width <= 500 });
    await call("Page.addScriptToEvaluateOnNewDocument", { source: `(() => {
      window.polishMetrics = { lcp: 0, cls: 0, shared: false };
      new PerformanceObserver(list => { for (const entry of list.getEntries()) window.polishMetrics.lcp = entry.startTime; }).observe({type:"largest-contentful-paint", buffered:true});
      new PerformanceObserver(list => { for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.polishMetrics.cls += entry.value; }).observe({type:"layout-shift", buffered:true});
      const start = document.startViewTransition?.bind(document);
      if (start) document.startViewTransition = (...args) => {
        const transition = start(...args);
        transition.ready.then(() => {
          window.polishMetrics.shared ||= document.getAnimations().some(animation => animation.effect?.pseudoElement?.includes("cap-photo-urban-001"));
        }).catch(() => {});
        return transition;
      };
    })()` });
    await work({ call, evaluate, until, go, click, screenshot, stock });
    assert.equal(exceptions, 0, "Unexpected browser exceptions");
    assert.deepEqual(network, [], "Unexpected browser console or network errors");
  } finally {
    socket.close();
    await fetch(new URL("/json/close/" + target.id, debug));
  }
}

async function checkCollection(width, height, label) {
  await inTab(width, height, async page => {
    await page.go("/catalogo");
    await page.until('document.querySelectorAll(".catalog-card").length === 6 && document.querySelector(".catalog-card img").naturalWidth > 0', "Catalogue cards missing");
    await page.screenshot("catalogo-" + label);
    const metrics = await page.evaluate(`({
      ...window.polishMetrics,
      requests: performance.getEntriesByType("resource").length,
      domReady: performance.getEntriesByType("navigation")[0].domContentLoadedEventEnd
    })`);
    console.log(label + " local catalogue", JSON.stringify(metrics));
    await page.evaluate('document.querySelector(".catalog-grid").scrollIntoView({ block:"start", behavior:"instant" })');
    await page.screenshot("tarjetas-" + label);
    await page.evaluate('window.scrollTo({ top:0, behavior:"instant" })');

    const link = ".catalog-card-link";
    await page.evaluate(`(() => { const link = document.querySelector("${link}"); link.focus({preventScroll:true}); link.dispatchEvent(new PointerEvent("pointerover", { bubbles:true, pointerType:"mouse" })); })()`);
    await pause(850);
    if (width > 500) {
      await page.evaluate(`document.querySelector(".catalog-card-media").dispatchEvent(new PointerEvent("pointermove", { bubbles:true, pointerType:"mouse", clientX:270, clientY:670 }))`);
      await page.until('document.querySelector(".catalog-card-media").hasAttribute("data-depth-active")', "Pointer depth missing");
    }
    await page.click(link);
    await page.until('location.pathname === "/producto/urban-cap-classic" && !!document.querySelector(".product-figure img")', "Product navigation failed");
    await page.screenshot("producto-" + label);
    assert.equal(await page.evaluate('performance.getEntriesByType("resource").some(entry => new URL(entry.name).pathname.endsWith(".glb"))'), false, "Editorial browsing loaded the 3D model");
    if (width > 500) {
      assert.equal(await page.evaluate("window.polishMetrics.shared"), true, "Shared product transition missing");
      console.log("Shared product transition observed.");
    }

    let colors = 0;
    const products = width > 500 ? catalogue.products : catalogue.products.slice(0, 1);
    for (const [productIndex, product] of products.entries()) {
      if (productIndex) await page.go("/producto/" + product.slug);
      for (const [index, variant] of product.variantes.entries()) {
        const selector = 'input[name="color-producto"]';
        await page.until(`document.querySelectorAll(${JSON.stringify(selector)}).length === ${product.variantes.length}`, "Variants missing");
        await page.evaluate(`document.querySelectorAll(${JSON.stringify(selector)})[${index}].click()`);
        const expected = JSON.stringify(variant.imagen);
        await page.until(`(() => { const img = document.querySelector(".product-figure img"); if (!img?.naturalWidth) return false;
          const src = new URL(img.currentSrc); return (src.searchParams.get("url") ?? src.pathname) === ${expected}
            && document.querySelectorAll('input[name="color-producto"]')[${index}].checked; })()`,
        "Incorrect image for " + variant.id);
        await page.until(`document.querySelector(".polish-purchase-quote p").textContent === ${JSON.stringify(variant.disponible ? "Disponible" : "Agotada")}`, "Incorrect inventory state for " + variant.id);
        if (variant.studioColor?.corona && product.studio?.customLab) {
          assert.equal(await page.evaluate('new URL(document.querySelector(".studio-toggle a").href).searchParams.get("color")'), variant.studioColor.corona);
        }
        colors++;
      }
    }
    console.log(label + ": " + colors + " SKU images, selection and stock labels.");

    await page.go("/producto/urban-cap-classic");
    const favoriteToggle = ".product-description .favorite-toggle";
    await page.until('Object.keys(document.querySelector(".product-description .favorite-toggle")).some(key => key.startsWith("__reactProps"))', "Favorite toggle not hydrated");
    await pause(100);
    const wasSaved = await page.evaluate('document.querySelector(".product-description .favorite-toggle").ariaPressed === "true"');
    if (!wasSaved) await page.click(favoriteToggle);
    await page.until('document.querySelector(".product-description .favorite-toggle").ariaPressed === "true"', "Favorite toggle did not save");
    await page.go("/favoritos");
    const savedCard = '.catalog-card:has(a[href="/producto/urban-cap-classic"])';
    await page.until(`!!document.querySelector(${JSON.stringify(savedCard)})`, "Saved favorite missing");
    await page.screenshot("favoritos-" + label);
    await page.click(savedCard + " .favorite-toggle");
    await page.until(`!document.querySelector(${JSON.stringify(savedCard)})`, "Removed favorite still visible");
    if (await page.evaluate('document.querySelectorAll(".catalog-card").length === 0')) {
      await page.until('document.querySelector(".polish-empty h2")?.textContent.includes("favoritos")', "Favorites empty state missing");
    }
    if (wasSaved) {
      await page.go("/producto/urban-cap-classic");
      await page.click(favoriteToggle);
      await page.until('document.querySelector(".product-description .favorite-toggle").ariaPressed === "true"', "Original favorite not restored");
    }

    const fixture = structuredClone(catalogue);
    Object.assign(fixture.products[0].variantes[1], { disponible: true, stock: 2 });
    await page.stock(fixture);
    await page.go("/producto/urban-cap-classic");
    await page.evaluate('document.querySelectorAll(\'input[name="color-producto"]\')[1].click()');
    await page.until('document.querySelector(".polish-purchase button.action")?.textContent.includes("Añadir")', "In-stock color did not become purchasable");
    await page.click(".polish-purchase button.action");
    await page.click(".polish-purchase button.action");
    await page.until('document.querySelector(".polish-purchase button.action")?.disabled', "Quantity exceeded fixture stock");
    await page.go("/carrito");
    const testedRow = '.cart-row:has(button[aria-label="Quitar Urban Cap Classic en Carbón"])';
    const rowSelector = JSON.stringify(testedRow);
    await page.until(`document.querySelector(${rowSelector})?.querySelector("select")?.value === "2"`, "Cart got the wrong SKU");
    await page.screenshot("carrito-" + label);
    await page.evaluate(`(() => { const select = document.querySelector(${rowSelector}).querySelector("select"); select.value="1"; select.dispatchEvent(new Event("change", {bubbles:true})); })()`);
    await page.until('document.querySelector(".polish-feedback").textContent.includes("Cantidad actualizada")', "Quantity feedback missing");
    await page.click(testedRow + " button");
    await page.until(`!document.querySelector(${rowSelector})`, "Removed variant still visible");
    if (await page.evaluate('document.querySelectorAll(".cart-row").length === 0')) {
      await page.until('document.querySelector(".polish-empty h2")?.textContent.includes("carrito")', "Cart empty state missing");
    }
    await page.call("Fetch.disable");

    await page.go("/mis-disenos");
    await page.until('document.querySelector(".polish-empty h2")?.textContent.includes("archivo")', "Designs empty state missing");
    const version = JSON.stringify(catalogue.products[0].studio.modelo.version);
    const fixtureId = await page.evaluate(`new Promise((resolve, reject) => {
      const request = indexedDB.open("capverse-custom-lab", 1);
      request.onsuccess = () => {
        const db = request.result;
        const tx = db.transaction("designs", "readwrite");
        const now = new Date().toISOString();
        const id = crypto.randomUUID();
        tx.objectStore("designs").put({ id, schema:1, productId:"urban-001", versionModelo:${version},
          name:"Diseño QA", created:now, updated:now, colores:{corona:"#313946",visera:"#292f3a"}, acabados:{}, graphics:{} });
        tx.oncomplete = () => { db.close(); resolve(id); };
        tx.onerror = reject;
      };
      request.onerror = reject;
    })`);
    await page.go("/mis-disenos");
    await page.until('document.querySelector(".lab-saved-info h2")?.textContent === "Diseño QA"', "Saved design missing");
    await page.screenshot("disenos-" + label);
    await page.evaluate('[...document.querySelectorAll(".lab-saved-info button")].find(button => button.textContent === "Renombrar").click()');
    await page.until('!!document.querySelector(".lab-saved-info input")', "Rename field missing");
    await page.evaluate(`(() => {
      const input = document.querySelector(".lab-saved-info input");
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, "Revisión QA");
      input.dispatchEvent(new Event("input", { bubbles: true }));
    })()`);
    await page.click(".lab-saved-info button[type=submit]");
    await page.until('document.querySelector(".lab-saved-info h2")?.textContent === "Revisión QA"', "Design rename failed");
    await page.evaluate('[...document.querySelectorAll(".lab-saved-info button")].find(button => button.textContent === "Duplicar").click()');
    await page.until('document.querySelectorAll(".lab-saved-card").length === 2', "Design duplication failed");
    await page.evaluate('[...document.querySelectorAll(".lab-saved-card")].find(card => card.querySelector("h2").textContent.endsWith("(copia)")).querySelector(".lab-actions button:last-child").click()');
    await page.click(".lab-confirm button");
    await page.until('document.querySelectorAll(".lab-saved-card").length === 1', "Design confirmation failed");
    await page.evaluate(`new Promise((resolve, reject) => {
      const request = indexedDB.open("capverse-custom-lab", 1);
      request.onsuccess = () => {
        const tx = request.result.transaction("designs", "readwrite");
        tx.objectStore("designs").delete(${JSON.stringify(fixtureId)});
        tx.oncomplete = () => { request.result.close(); resolve(true); };
        tx.onerror = reject;
      };
      request.onerror = reject;
    })`);

    await checkTrace(page, label);
  });
}

async function checkTrace(page, label) {
  await page.go("/lookbook#bocetos");
  await page.until('document.querySelector(".editorial-trace-stage img")?.naturalWidth > 0', "Concept art missing");
  await page.evaluate('document.querySelector("#bocetos").scrollIntoView({behavior:"instant"})');
  await page.until('document.querySelector(".editorial-trace-layout").dataset.revealed === "true"', "Drawing reveal not started");
  await page.until('getComputedStyle(document.querySelector(".editorial-trace-stroke")).animationName === "trace-ink"', "Stroke animation missing");
  await page.evaluate('document.querySelector(".editorial-trace-figure").scrollIntoView({behavior:"instant",block:"center"})');
  await page.screenshot("trazo-concepto-" + label);
  for (const [position, product] of catalogue.products.entries()) {
    await page.click(`.editorial-trace-models button:nth-child(${position + 1})`);
    for (const [index, phase] of ["concepto", "trazado", "foto"].entries()) {
      await page.click(`.editorial-trace-phases button:nth-child(${index + 1})`);
      const expected = phase === "foto" ? product.imagenEditorial : `/editorial/sketches/${product.id}-${phase}.svg`;
      await page.until(`(() => { const img = document.querySelector(".editorial-trace-stage img");
        return img?.naturalWidth && new URL(img.currentSrc).pathname === ${JSON.stringify(expected)}; })()`,
      "Incorrect art for " + product.id + " " + phase);
      if (phase !== "foto") await page.until('document.querySelector(".editorial-trace-stroke use")?.getBBox().width > 0', "Vector outline failed to load");
    }
  }
  await page.screenshot("trazo-fotografia-" + label);
  await page.click(".editorial-trace-phases button:nth-child(2)");
  await page.evaluate('document.querySelector(".editorial-trace-figure").scrollIntoView({behavior:"instant",block:"center"})');
  await page.screenshot("trazo-construccion-" + label);
  await checkViewer(page, label);
}

async function checkViewer(page, label) {
  const touch = label === "movil";
  async function tap(x, y) {
    if (touch) {
      await page.call("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
      await page.call("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    } else {
      await page.call("Input.dispatchMouseEvent", { type: "mousePressed", button: "left", clickCount: 1, x, y });
      await page.call("Input.dispatchMouseEvent", { type: "mouseReleased", button: "left", clickCount: 1, x, y });
    }
  }
  assert.equal(await page.evaluate(`!!document.querySelector('#bocetos details, #bocetos a[href^="/svgs/"]') ||
    document.querySelector('#bocetos').textContent.includes("Archivo histórico")`), false);
  await page.evaluate('document.querySelector(".editorial-trace-figure").scrollIntoView({behavior:"instant",block:"center"})');
  await page.screenshot("trazo-sin-archivo-" + label);
  for (const method of ["button", "escape", "backdrop"]) {
    const beforeOpen = await page.evaluate("scrollY");
    await page.click(".editorial-trace-figure button");
    await page.until('document.querySelector(".editorial-trace-dialog").open && document.querySelector(".editorial-trace-dialog img").naturalWidth > 0', "Zoom unavailable");
    await pause(230);
    const state = await page.evaluate(`(() => {
      const box = document.querySelector(".editorial-trace-dialog").getBoundingClientRect();
      return {
        locked: getComputedStyle(document.documentElement).overflowY === "hidden",
        centered: Math.abs((box.left + box.right) / 2 - innerWidth / 2) < 3
          && Math.abs((box.top + box.bottom) / 2 - innerHeight / 2) < 3,
        scale: document.querySelector(".editorial-trace-dialog img").getBoundingClientRect().width
          / document.querySelector(".editorial-trace-stage img").getBoundingClientRect().width
      };
    })()`);
    assert.ok(state.locked && state.centered && state.scale > 1.3, "Modal layout or scroll lock failed: " + JSON.stringify(state));
    const scroll = await page.evaluate("scrollY");
    const wheel = () => page.call("Input.dispatchMouseEvent", { type: "mouseWheel", x: 3, y: 3, deltaX: 0, deltaY: -340 });
    await wheel();
    await pause(170);
    assert.equal(await page.evaluate("scrollY"), scroll, "Background scrolled with modal open");
    if (method === "button") {
      await page.screenshot("trazo-ampliacion-" + label);
      const { x, y } = await page.evaluate(`(() => { const b = document.querySelector(".editorial-trace-dialog button").getBoundingClientRect();
        return { x:(b.left + b.right)/2, y:(b.top + b.bottom)/2 }; })()`);
      await tap(x, y);
    } else if (method === "escape") {
      await page.call("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
      await page.call("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
    } else {
      await tap(3, 3);
    }
    await page.until('!document.querySelector(".editorial-trace-dialog").open && document.activeElement.matches(".editorial-trace-figure button") && getComputedStyle(document.documentElement).overflowY !== "hidden"', "Modal did not close, unlock, or restore focus: " + method);
    await wheel();
    await page.until(`scrollY < ${beforeOpen}`, "Page did not scroll after closing: " + method);
    await page.evaluate('document.querySelector(".editorial-trace-figure").scrollIntoView({behavior:"instant",block:"center"})');
  }
  console.log(label + ": zoom, button, Escape, backdrop, focus and scroll passed");
}

async function checkPrices(page) {
  const currency = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", currencyDisplay: "code", maximumFractionDigits: 0 });
  const display = amount => currency.format(amount).replace(/\s/g, " ");
  const variants = catalogue.products.flatMap(product => product.variantes);
  assert.equal(variants.length, 18);
  assert.equal(Math.min(...variants.map(variant => variant.unitPriceCop)), 30000);
  await page.go("/catalogo");
  for (const product of catalogue.products) {
    const cardSelector = JSON.stringify(`.catalog-card:has(a[href="/producto/${product.slug}"]) .catalog-card-meta strong`);
    const minimum = Math.min(...product.variantes.map(variant => variant.unitPriceCop));
    assert.equal(product.precio, minimum);
    await page.until(`document.querySelector(${cardSelector})?.textContent.replace(/\\s/g, " ") === ${JSON.stringify(display(minimum))}`, "Catalogue minimum differs: " + product.id);
  }
  for (const product of catalogue.products) {
    await page.go("/producto/" + product.slug);
    for (const [index, variant] of product.variantes.entries()) {
      await page.evaluate(`document.querySelectorAll('input[name="color-producto"]')[${index}].click()`);
      await page.until(`document.querySelectorAll('input[name="color-producto"]')[${index}].checked &&
        document.querySelector(".polish-purchase-quote strong")?.textContent.replace(/\\s/g, " ") === ${JSON.stringify(display(variant.unitPriceCop))}`,
      "Incorrect price on product page: " + variant.id);
    }
  }
  const previous = await page.evaluate('localStorage.getItem("capverse:carrito")');
  const fixture = Object.fromEntries(variants.map(variant => [variant.id, 2]));
  try {
    await page.evaluate(`localStorage.setItem("capverse:carrito", ${JSON.stringify(JSON.stringify(fixture))})`);
    await page.go("/carrito");
    await page.until('document.querySelectorAll(".cart-row").length === 18', "Cart SKU prices missing");
    for (const product of catalogue.products) {
      for (const variant of product.variantes) {
        const row = JSON.stringify(`.cart-row:has(button[aria-label="Quitar ${product.nombre} en ${variant.nombre}"])`);
        await page.until(`document.querySelector(${row})?.textContent.replace(/\\s/g, " ").includes(${JSON.stringify(display(variant.unitPriceCop))})`, "Cart price differs: " + variant.id);
      }
    }
    const total = variants.reduce((sum, variant) => sum + variant.unitPriceCop * 2, 0);
    await page.until(`document.querySelector(".polish-cart-total strong")?.textContent.replace(/\\s/g, " ") === ${JSON.stringify(display(total))}`, "Cart total differs");
    console.log("PASS catalogue, product SKU and cart: 18 prices, minimum COP 30,000, local cart total COP " + total);
  } finally {
    await page.evaluate(previous === null ? 'localStorage.removeItem("capverse:carrito")' : `localStorage.setItem("capverse:carrito", ${JSON.stringify(previous)})`);
  }
}

async function checkStudio(page, label) {
  const select = async (selector, value) => {
    await page.evaluate(`(() => { const input = document.querySelector(${JSON.stringify(selector)});
      input.value = ${JSON.stringify(value)}; input.dispatchEvent(new Event("change", {bubbles:true})); })()`);
  };
  await page.go("/producto/urban-cap-classic");
  await page.click(".studio-toggle button");
  await page.until('!!document.querySelector(".studio-canvas[data-ready=true] canvas")', "Product Studio did not render");
  await select('select[aria-label="Encuadre"]', "lateral");
  await page.until('document.querySelector(\'select[aria-label="Encuadre"]\').value === "lateral"', "Camera preset missing");
  await page.click('button[aria-label="Girar a la derecha"]');
  await page.until('document.querySelector(\'select[aria-label="Encuadre"]\').value === "manual"', "Manual rotation unavailable");
  await page.evaluate('document.querySelector(".studio-viewport").scrollIntoView({behavior:"instant",block:"center"})');
  await page.screenshot("studio-preview-" + label);

  await page.go("/personalizar/urban-cap-classic");
  await page.until('!!document.querySelector(".studio-canvas[data-ready=true] canvas")', "Custom Lab did not render");
  await page.click('.lab-tabs button:last-child');
  await page.click('.lab-tool button:first-child');
  await page.until('!document.querySelector(\'[aria-label="Historial"] button:nth-child(2)\').disabled', "Preset did not update design history");
  await page.evaluate(`(() => {
    const input = document.querySelector(".lab-save input");
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, "Preview QA " + ${JSON.stringify(label)});
    input.dispatchEvent(new Event("input", {bubbles:true}));
  })()`);
  await page.click(".lab-save .lab-fields button");
  const id = await page.until('new URLSearchParams(location.search).get("diseno")', "Design was not saved");
  try {
    await page.screenshot("custom-lab-preview-" + label);
    await page.go("/mis-disenos");
    await page.until(`!!document.querySelector(${JSON.stringify('a[href*="' + id + '"]')})`, "Local design missing on saved page");
    await page.go("/probador");
    await page.until(`!!document.querySelector(${JSON.stringify('#avatar-design option[value="' + id + '"]')})`, "Saved design missing from try-on");
    await select("#avatar-design", id);
    await page.click(".commerce-panel > button.action");
    await page.until('!!document.querySelector(".avatar-viewport[data-ready=true] canvas")', "Try-on did not render");
    await select("#avatar-pose", "posterior");
    await page.click('.avatar-viewport + .commerce-panel .lab-actions button:first-child');
    await page.until('document.querySelector(\'.avatar-viewport + .commerce-panel .lab-actions button:first-child\').ariaPressed === "true"', "Visor orientation did not change");
    await page.evaluate('document.querySelector(".avatar-viewport").scrollIntoView({behavior:"instant",block:"center"})');
    await page.screenshot("probador-preview-" + label);
  } finally {
    await page.evaluate(`new Promise((resolve, reject) => {
      const request = indexedDB.open("capverse-custom-lab", 1);
      request.onsuccess = () => {
        const tx = request.result.transaction("designs", "readwrite");
        tx.objectStore("designs").delete(${JSON.stringify(id)});
        tx.oncomplete = () => { request.result.close(); resolve(true); };
        tx.onerror = reject;
      };
      request.onerror = reject;
    })`);
  }
  console.log(label + ": Studio, Custom Lab, saved design and try-on rendered");
}

if (pricesOnly) {
  await inTab(1440, 900, checkPrices);
} else if (studioOnly) {
  await inTab(1440, 900, page => checkStudio(page, "escritorio"));
  await inTab(390, 844, page => checkStudio(page, "movil"));
} else if (viewerOnly) {
  for (const [width, height, label] of [[1440, 900, "escritorio"], [390, 844, "movil"]]) {
    await inTab(width, height, async page => {
      await page.go("/lookbook#bocetos");
      await page.click(".editorial-trace-phases button:nth-child(2)");
      await page.until('document.querySelector(".editorial-trace-stage[data-phase=trazado] img")?.naturalWidth > 0', "Sketch missing");
      await checkViewer(page, label);
    });
  }
} else if (closingOnly) {
  await inTab(1440, 900, async page => {
    await checkTrace(page, "escritorio");
    await checkPrices(page);
  });
  await inTab(390, 844, async page => {
    await checkTrace(page, "movil");
    await page.call("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    assert.equal(await page.evaluate('getComputedStyle(document.querySelector(".editorial-trace-stroke")).animationName'), "none");
  });
  console.log("PASS 12 SVG, 6 photographs, viewer and reduced motion.");
} else {
await checkCollection(1440, 900, "escritorio");
await checkCollection(390, 844, "movil");
await inTab(390, 844, async page => {
  await page.call("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  await page.go("/catalogo?color=%232A2A2A");
  await page.until('document.querySelectorAll(".catalog-card").length === 1', "Color filter failed");
  assert.equal(await page.evaluate('getComputedStyle(document.querySelector(".catalog-card")).animationName'), "none");
  await page.go("/");
  assert.equal(await page.evaluate('!!document.querySelector(".capverse-entry-layer[open]")'), false);
  await page.click(".coverflow-controls button:last-child");
  await page.until('document.querySelector(".coverflow-viewport").dataset.active === "1" && document.querySelector(".coverflow-dots button:nth-child(2)").ariaCurrent === "true"', "Carousel indicator disagrees with selected card");
  await page.evaluate('document.querySelector(".coverflow-viewport").dispatchEvent(new KeyboardEvent("keydown", {key:"End", bubbles:true}))');
  await page.until('document.querySelector(".coverflow-controls button:last-child").disabled && document.querySelector(".coverflow-dots button:last-child").ariaCurrent === "true"', "End key or terminal indicator failed");
});
console.log("PASS desktop/mobile, inventory isolation, favorites, cart, design controls, archive, filters, carousel and reduced motion.");
}
