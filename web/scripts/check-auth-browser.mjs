import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { checkBrowserTarget } from "./browser-target.mjs";

for (const file of [".env.backend-test.local", ".env.local"]) {
  if (fs.existsSync(file)) process.loadEnvFile(file);
}
const app = new URL(process.argv[2] ?? "http://localhost:3197");
const debug = new URL(process.argv[3] ?? "http://localhost:9353");
checkBrowserTarget(app, debug);
const supabase = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL);
const account = process.argv.includes("--account=B") ? "B" : "A";
const credentials = {
  email: process.env[`CAPVERSE_TEST_EMAIL_${account}`],
  password: process.env[`CAPVERSE_TEST_PASSWORD_${account}`],
};
assert.ok(credentials.email && credentials.password, "Test account required");
const output = process.argv[4] ?? path.join(process.env.PUBLIC, "Documents", "Wondershare", "CreatorTemp");
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const pages = [];

async function open() {
  const target = await (await fetch(new URL("/json/new?about:blank", debug), { method: "PUT" })).json();
  const socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  let sequence = 0;
  let errors = 0;
  const pending = new Map();
  const intercepts = new Map();

  function call(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = ++sequence;
      pending.set(id, { resolve, reject });
      socket.send(JSON.stringify({ id, method, params }));
    });
  }

  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (message.id) {
      const entry = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) entry?.reject(Error("DevTools command failed: " + message.error.message));
      else entry?.resolve(message.result);
    }
    if (message.method === "Runtime.exceptionThrown") errors++;
    if (message.method === "Fetch.requestPaused") {
      const { requestId, request } = message.params;
      const entry = intercepts.get(new URL(request.url).pathname);
      const preflight = request.method === "OPTIONS";
      if (!entry || (!preflight && entry.method !== request.method)) {
        void call("Fetch.continueRequest", { requestId });
        return;
      }
      if (!preflight) entry.count++;
      void call("Fetch.fulfillRequest", {
        requestId,
        responseCode: preflight ? 204 : entry.status,
        responseHeaders: Object.entries({
          "Content-Type": "application/json",
          "Access-Control-Allow-Origin": app.origin,
          "Access-Control-Allow-Headers": "apikey,authorization,content-type,x-client-info,x-supabase-api-version,prefer,content-profile",
          "Access-Control-Allow-Methods": "POST,PUT,OPTIONS",
          "Access-Control-Expose-Headers": "x-supabase-api-version",
          "x-supabase-api-version": "2024-01-01",
        }).map(([name, value]) => ({ name, value })),
        ...(preflight || entry.status === 204 ? {} : { body: Buffer.from(JSON.stringify(entry.body)).toString("base64") }),
      });
    }
  };

  async function evaluate(expression) {
    const response = await call("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (response.exceptionDetails) throw Error("Browser evaluation failed; private details suppressed");
    return response.result.value;
  }

  async function until(expression, label) {
    const deadline = Date.now() + 15000;
    while (Date.now() < deadline) {
      if (await evaluate(expression)) return;
      await pause(100);
    }
    throw Error(label);
  }

  async function resize(width, height) {
    await call("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 500 });
  }

  async function go(route) {
    await call("Page.navigate", { url: new URL(route, app).href });
    await until('document.readyState === "complete" && !!document.querySelector("main h1")', "Page unavailable");
  }

  async function click(label, scope = "main") {
    const found = await evaluate(`(() => {
      const root = document.querySelector(${JSON.stringify(scope)});
      const button = [...root.querySelectorAll("button")].find(el => el.textContent.includes(${JSON.stringify(label)}) && !el.disabled);
      if (!button) return false;
      button.click();
      return true;
    })()`);
    assert.ok(found, "Expected enabled button: " + label);
  }

  async function fill(name, value) {
    await until(`!!document.querySelector('[name="${name}"]')`, "Expected field " + name);
    await evaluate(`(() => {
      const input = document.querySelector('[name="${name}"]');
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, ${JSON.stringify(value)});
      input.dispatchEvent(new Event("input", { bubbles: true }));
    })()`);
  }

  async function screenshot(name, { full = false, redact = false } = {}) {
    await pause(650);
    if (redact) await evaluate(`document.querySelector('section:has([name="displayName"]) h2 + p').style.filter = "blur(5px)"`);
    try {
      const layout = full ? (await call("Page.getLayoutMetrics")).cssContentSize : null;
      const { data } = await call("Page.captureScreenshot", {
        format: "png",
        ...(layout ? { captureBeyondViewport: true, clip: { x: 0, y: 0, width: layout.width, height: layout.height, scale: 1 } } : {}),
      });
      fs.writeFileSync(path.join(output, "capverse-member-" + name + ".png"), Buffer.from(data, "base64"));
    } finally {
      if (redact) await evaluate(`document.querySelector('section:has([name="displayName"]) h2 + p').style.filter = ""`);
    }
  }

  async function intercept(routes) {
    intercepts.clear();
    for (const [route, entry] of Object.entries(routes)) intercepts.set(route, { count: 0, ...entry });
    await call("Fetch.enable", { patterns: [...intercepts.keys()].map(route => ({ urlPattern: supabase.origin + route + "*" })) });
  }

  await call("Runtime.enable");
  await call("Page.enable");
  await call("Page.bringToFront");
  const page = { target, socket, call, evaluate, until, go, click, fill, resize, screenshot, intercept,
    count: route => intercepts.get(route)?.count, errors: () => errors };
  pages.push(page);
  return page;
}

const readHeading = title => `document.querySelector("main h1")?.textContent === ${JSON.stringify(title)}`;
const notice = text => `[...document.querySelectorAll('main [role="status"]')].some(node => node.textContent.includes(${JSON.stringify(text)}))`;
const quota = { method: "POST", status: 429, body: { code: "over_email_send_rate_limit", msg: "email rate limit exceeded" } };

try {
  const page = await open();
  await page.resize(1440, 900);
  await page.go("/cuenta");
  await page.until(readHeading("Iniciar sesión"), "Login unavailable");
  assert.equal(await page.evaluate('getComputedStyle(document.querySelector(".memberAccess")).display'), "grid", "Account styles missing");
  await page.until('document.querySelector(".memberEditorial img").naturalWidth > 0', "Editorial image missing");
  await page.screenshot("login-desktop");
  await page.resize(390, 900);
  await page.screenshot("login-mobile");
  assert.ok(await page.evaluate("document.documentElement.scrollWidth === innerWidth"), "Mobile overflows");
  assert.ok(await page.evaluate('document.querySelector(".memberPrimary").getBoundingClientRect().bottom <= innerHeight'), "Mobile login action below initial viewport");
  await page.call("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  assert.ok(await page.evaluate('parseFloat(getComputedStyle(document.querySelector("main h1")).animationDuration) < 0.01'), "Reduced motion ignored");
  await page.call("Emulation.setEmulatedMedia", { features: [] });

  await page.click("Crear cuenta");
  await page.until(readHeading("Crear cuenta"), "Registration unavailable");
  assert.ok(await page.evaluate('document.activeElement === document.querySelector("main h1")'), "Mode change should focus its heading");
  assert.ok(await page.evaluate('document.querySelector("[name=password]").minLength === 8'));
  await page.screenshot("registro-mobile");
  await page.resize(1440, 900);
  await page.screenshot("registro-desktop");

  await page.click("Iniciar sesión");
  await page.fill("email", "capverse-qa@example.invalid");
  await page.click("¿Olvidaste");
  await page.until(readHeading("Recuperar contraseña"), "Recovery unavailable");
  assert.equal(await page.evaluate('document.querySelector("[name=email]").value'), "capverse-qa@example.invalid");
  assert.equal(await page.evaluate('document.querySelector("[name=password]")'), null);
  await page.fill("email", "");
  await page.screenshot("recuperacion-desktop");
  await page.resize(390, 900);
  await page.screenshot("recuperacion-mobile");

  await page.intercept({
    "/auth/v1/recover": { method: "POST", status: 200, body: {} },
    "/auth/v1/signup": quota,
  });
  await page.fill("email", "capverse-qa@example.invalid");
  await page.click("Enviar enlace");
  await page.until(notice("recibirás un enlace"), "Recovery feedback missing");
  assert.equal(page.count("/auth/v1/recover"), 1);
  await page.click("Volver a iniciar sesión");
  assert.ok(await page.evaluate('!document.querySelector("form button[type=submit], form button:last-child").disabled'), "Cooldown blocked login");

  await page.fill("email", credentials.email);
  await page.fill("password", credentials.password);
  await page.click("Entrar");
  await page.until('!!document.querySelector("[name=displayName]")', "Real session failed");
  await page.until('!document.querySelector("#orders-heading").parentElement.parentElement.textContent.includes("Cargando pedidos")', "Orders stayed loading");
  await page.screenshot("hub-mobile", { full: true, redact: true });
  assert.ok(await page.evaluate("document.documentElement.scrollWidth === innerWidth"), "Dashboard overflows on mobile");
  await page.resize(1440, 900);
  await page.screenshot("hub-desktop", { full: true, redact: true });

  await page.intercept({ "/rest/v1/capverse_profiles": { method: "POST", status: 204 } });
  await page.fill("displayName", "Miembro CAPVERSE");
  await page.click("Guardar nombre");
  await page.until(readHeading("Hola, Miembro CAPVERSE"), "Welcome did not update after profile save");
  assert.equal(page.count("/rest/v1/capverse_profiles"), 1);

  await page.intercept({
    "/rest/v1/rpc/capverse_merge_preferences": { method: "POST", status: 204 },
  });
  await page.click("Respaldar", '[aria-label="Favoritos y carrito"]');
  await page.until(notice("Favoritos y carrito respaldados"), "Backup feedback missing");
  assert.equal(page.count("/rest/v1/rpc/capverse_merge_preferences"), 1);
  await page.click("Recuperar", '[aria-label="Diseños del Custom Lab"]');
  await page.until(notice("recuperados en este navegador"), "Design restore feedback missing");
  await page.click("Recuperar", '[aria-label="Favoritos y carrito"]');
  await page.until(notice("Favoritos y carrito recuperados"), "Preferences restore feedback missing");

  await page.call("Fetch.disable");
  await page.evaluate(`(() => {
    const key = Object.keys(localStorage).find(key => key.startsWith("sb-") && key.endsWith("-auth-token"));
    const session = JSON.parse(localStorage.getItem(key));
    const { access_token, refresh_token, expires_at, token_type } = session;
    const hash = new URLSearchParams({ access_token, refresh_token, expires_at, token_type, expires_in: 3600, type: "recovery" });
    history.replaceState(history.state, "", "/cuenta#" + hash.toString());
    location.reload();
  })()`);
  await page.until(readHeading("Nueva contraseña"), "Recovery handoff did not open password form");
  assert.ok(await page.evaluate('!document.querySelector("[name=displayName]") && !location.hash'), "Recovery must hide the dashboard and clear the hash");
  await page.screenshot("nueva-contrasena-desktop");
  await page.resize(390, 900);
  await page.screenshot("nueva-contrasena-mobile");
  const recoveryUser = await page.evaluate(`(() => {
    const key = Object.keys(localStorage).find(key => key.startsWith("sb-") && key.endsWith("-auth-token"));
    return JSON.parse(localStorage.getItem(key)).user;
  })()`);
  await page.intercept({ "/auth/v1/user": { method: "PUT", status: 200, body: recoveryUser } });
  await page.fill("newPassword", "OnlyForInterceptedTest123!");
  await page.click("Guardar contraseña");
  await page.until(notice("Contraseña actualizada"), "Password reset feedback missing");
  assert.equal(page.count("/auth/v1/user"), 1);
  await page.call("Fetch.disable");

  const second = await open();
  await second.resize(1440, 900);
  await second.go("/cuenta");
  await second.until('!!document.querySelector("[name=displayName]")', "Session missing in second tab");
  await second.click("Cerrar sesión");
  await second.until(readHeading("Iniciar sesión"), "Logout failed");
  await page.until(readHeading("Iniciar sesión"), "Logout did not propagate");

  await page.intercept({ "/auth/v1/signup": quota });
  await page.click("Crear cuenta");
  await page.fill("email", "capverse-qa@example.invalid");
  await page.fill("password", "OnlyForInterceptedTest123!");
  await page.click("Registrarme");
  await page.until(notice("servicio de correo"), "Email quota message missing");
  assert.equal(page.count("/auth/v1/signup"), 1);
  assert.ok(await page.evaluate('document.querySelector("main form button:last-child").disabled'), "Registration cooldown missing");
  await page.click("Iniciar sesión");
  assert.ok(await page.evaluate('!document.querySelector("main form button:last-child").disabled'), "Login blocked by cooldown");
  await page.call("Fetch.disable");
  await page.evaluate('location.hash = "error=access_denied&error_code=otp_expired&error_description=PRIVATE_SENTINEL"');
  await page.until(notice("enlace"), "Expired link feedback missing");
  assert.equal(await page.evaluate("location.hash"), "");
  assert.equal(await page.evaluate('document.body.textContent.includes("PRIVATE_SENTINEL")'), false);

  assert.equal(pages.reduce((n, item) => n + item.errors(), 0), 0, "Unexpected JavaScript exception");
  console.log("PASS account experience: desktop/mobile, reduced motion, real session and order read, design restore, mocked profile save, preferences backup and mail, recovery handoff, and cross-tab logout.");
} finally {
  for (const page of pages) {
    page.socket.close();
    await fetch(new URL("/json/close/" + page.target.id, debug));
  }
}
