import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

// Local-only integration contract test. It refuses to run against remote hosts.
// Usage:
//   node web/supabase/tests/local-integration.mjs --status-file <status.env> [--mailpit http://127.0.0.1:54324]

const args = process.argv.slice(2);
function option(name, fallback) {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : fallback;
}

function parseEnv(text) {
  const values = new Map();
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const match = /^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/.exec(line);
    if (!match) continue;
    values.set(match[1], match[2].trim().replace(/^[\"']|[\"']$/g, ""));
  }
  return values;
}

const statusFile = option("--status-file");
if (!statusFile) {
  console.error("Falta --status-file con la salida de `supabase status -o env`.");
  process.exit(2);
}

const localEnv = parseEnv(readFileSync(statusFile, "utf8"));
const api = (option("--url") ?? localEnv.get("API_URL") ?? "").replace(/\/+$/, "");
const key = option("--key") ?? localEnv.get("PUBLISHABLE_KEY") ?? localEnv.get("ANON_KEY") ?? "";
const mailpit = (option("--mailpit") ?? "http://127.0.0.1:54324").replace(/\/+$/, "");

if (!api || !key) {
  console.error("Faltan API_URL o PUBLISHABLE_KEY en el archivo de estado local.");
  process.exit(2);
}

const apiUrl = new URL(api);
if (!["127.0.0.1", "localhost"].includes(apiUrl.hostname)) {
  console.error("Este contrato solo se ejecuta contra Supabase local; no se contactó el host remoto.");
  process.exit(2);
}
if (!/^sb_publishable_/.test(key) && key.split(".").length !== 3) {
  console.error("La clave no parece pública (publishable/anon). Se canceló la prueba.");
  process.exit(2);
}

const runId = Date.now().toString(36);
const initialPassword = "Capverse.Local.2026!";
const recoveredPassword = "Capverse.Local.2027!";
const results = [];
let failures = 0;

const sleep = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

function snippet(response) {
  const value = response?.data;
  const code = value && typeof value === "object" ? value.code ?? value.error_code : undefined;
  const message = value && typeof value === "object" ? value.message ?? value.msg : typeof value === "string" ? value : "";
  return [code, String(message ?? "").slice(0, 120)].filter(Boolean).join(" ");
}

async function test(name, body) {
  try {
    await body();
    failures -= 0;
    results.push({ name, ok: true });
    console.log(`PASS ${name}`);
  } catch (error) {
    failures += 1;
    results.push({ name, ok: false, message: error.message });
    console.log(`FAIL ${name}\n     ${String(error.message).replace(/\s+/g, " ").slice(0, 240)}`);
  }
}

function expectStatus(response, expected, label) {
  const allowed = Array.isArray(expected) ? expected : [expected];
  if (!allowed.includes(response.status)) {
    throw new Error(`${label}: esperaba ${allowed.join("/")} y recibió ${response.status} ${snippet(response)}`);
  }
}

function expectCode(response, code, label) {
  const body = response.data && typeof response.data === "object" ? response.data : {};
  const actual = typeof body.error_code === "string" ? body.error_code : body.code;
  assert.equal(actual, code, `${label}: esperaba código ${code}, recibió ${actual ?? "ninguno"} (${snippet(response)})`);
}

async function readResponse(response) {
  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }
  return { status: response.status, ok: response.ok, headers: response.headers, data, text };
}

async function authRequest(path, { method = "GET", token, body, redirect = "follow", headers = {} } = {}) {
  const response = await fetch(`${api}/auth/v1${path}`, {
    method,
    redirect,
    headers: {
      apikey: key,
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return readResponse(response);
}

async function restRequest(path, { method = "GET", token, body, headers = {} } = {}) {
  const response = await fetch(`${api}/rest/v1/${path}`, {
    method,
    headers: {
      apikey: key,
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return readResponse(response);
}

async function rpc(name, parameters, token) {
  return restRequest(`rpc/${name}`, { method: "POST", token, body: parameters });
}

async function publicJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`No se pudo leer ${new URL(url).pathname}: HTTP ${response.status}`);
  return response.json();
}

async function login(email, password, label) {
  const response = await authRequest("/token?grant_type=password", {
    method: "POST",
    body: { email, password },
  });
  expectStatus(response, 200, `${label}: inicio de sesión`);
  assert.ok(response.data?.access_token, `${label}: falta access_token`);
  assert.ok(response.data?.refresh_token, `${label}: falta refresh_token`);
  return response.data;
}

function messageRecipients(message) {
  const list = message?.To ?? message?.to ?? [];
  return (Array.isArray(list) ? list : []).map((entry) =>
    String(entry?.Address ?? entry?.address ?? entry?.Email ?? entry?.email ?? "").toLowerCase(),
  );
}

async function emailLink(email) {
  for (let attempt = 0; attempt < 48; attempt += 1) {
    const listing = await publicJson(`${mailpit}/api/v1/messages?limit=100`);
    const messages = Array.isArray(listing?.messages) ? listing.messages : [];
    const found = messages.find((message) => messageRecipients(message).includes(email.toLowerCase()));
    if (found) {
      const id = found.ID ?? found.id;
      const detail = await publicJson(`${mailpit}/api/v1/message/${encodeURIComponent(id)}`);
      const content = [detail.HTML, detail.Text, detail.html, detail.text]
        .filter((part) => typeof part === "string" && part.length)
        .join("\n")
        .replace(/&amp;/g, "&")
        .replace(/&#x2F;|&#47;/g, "/")
        .replace(/&#39;/g, "'")
        .replace(/&quot;/g, '"');
      const links = [...content.matchAll(/(?:https?:\/\/|capverse:\/\/)[^\s"'<>\\]+/g)]
        .map((match) => match[0].replace(/[.,;)]$/, ""));
      const link = links.find((candidate) => /\/auth\/v1\/verify|\/auth\/confirm|token_hash=/.test(candidate));
      if (link) return link;
    }
    await sleep(250);
  }
  throw new Error(`No llegó el correo de ${email} a Mailpit local.`);
}

async function consumeLink(link, expectedTarget, label) {
  const response = await fetch(link, { redirect: "manual" });
  let location = response.headers.get("location") ?? "";
  if (!location) {
    const body = await response.text();
    const scripted = /location\.(?:href|replace)\s*=\s*\(?["']([^"']+)["']/i.exec(body)
      ?? /window\.location\s*=\s*["']([^"']+)["']/i.exec(body);
    location = scripted?.[1] ?? "";
  }
  assert.ok(location, `${label}: el enlace no redirigió (HTTP ${response.status})`);

  const target = new URL(location, `${api}/`);
  const expected = new URL(expectedTarget);
  assert.equal(target.protocol, expected.protocol, `${label}: protocolo de retorno inesperado`);
  assert.equal(target.host, expected.host, `${label}: host de retorno inesperado`);
  assert.equal(target.pathname, expected.pathname, `${label}: ruta de retorno inesperada`);

  const values = new Map();
  for (const [name, value] of target.searchParams) values.set(name, value);
  for (const part of target.hash.replace(/^#/, "").split("&")) {
    if (!part) continue;
    const [name, value = ""] = part.split("=");
    values.set(decodeURIComponent(name), decodeURIComponent(value));
  }
  const accessToken = values.get("access_token");
  assert.ok(accessToken, `${label}: el retorno no trajo access_token (flujo ${values.get("code") ? "PKCE" : "desconocido"})`);
  return {
    access_token: accessToken,
    refresh_token: values.get("refresh_token"),
    redirect: `${target.protocol}//${target.host}${target.pathname}`,
  };
}

async function signUp(label, redirect = "http://127.0.0.1:3000/cuenta", password = initialPassword) {
  const email = `capverse.${runId}.${label}@example.invalid`;
  const response = await authRequest(`/signup?redirect_to=${encodeURIComponent(redirect)}`, {
    method: "POST",
    body: { email, password },
  });
  expectStatus(response, 200, `registro ${label}`);
  const user = response.data?.user ?? response.data;
  assert.ok(user?.id, `registro ${label}: falta usuario`);
  assert.equal(response.data?.access_token ?? null, null, `registro ${label}: la confirmación de correo no está activa`);
  return { label, email, password, id: user.id };
}

async function confirmUser(user, redirect = "http://127.0.0.1:3000/cuenta") {
  const link = await emailLink(user.email);
  return consumeLink(link, redirect, `confirmación ${user.label}`);
}

const orderA = [];
const orderB = [];
let ownerA;
let ownerB;
let sessionA;
let sessionB;
let tokenA;
let tokenB;
let anonPlaceOrder;

async function readCatalogue(token) {
  const response = await rpc("capverse_catalogue", {}, token);
  expectStatus(response, 200, "catálogo");
  assert.ok(Array.isArray(response.data), "catálogo: respuesta no es arreglo");
  return response.data;
}

function variantsOf(products) {
  return products.flatMap((product) => (product.variants ?? []).map((variant) => ({ ...variant, productId: product.product_id })));
}

function stockOf(products, sku) {
  return variantsOf(products).find((variant) => variant.id === sku)?.stock;
}

function resetOrderState() {
  orderA.length = 0;
  orderB.length = 0;
}

async function main() {
  console.log(`Entorno local: ${apiUrl.origin} | Mailpit: ${new URL(mailpit).origin}`);

  try {
    ownerA = await signUp("a");
    ownerB = await signUp("b");

    const blocked = await authRequest("/token?grant_type=password", {
      method: "POST",
      body: { email: ownerA.email, password: ownerA.password },
    });
    expectStatus(blocked, 400, "login sin confirmar");
    expectCode(blocked, "email_not_confirmed", "login sin confirmar");

    const confirmedA = await confirmUser(ownerA);
    sessionA = await login(ownerA.email, ownerA.password, "cuenta A");
    assert.equal(sessionA.user.id, ownerA.id);
    assert.ok(confirmedA.access_token);

    const recoverRequest = await authRequest(
      `/recover?redirect_to=${encodeURIComponent("http://127.0.0.1:3000/cuenta")}`,
      { method: "POST", body: { email: ownerA.email } },
    );
    expectStatus(recoverRequest, 200, "solicitar recuperación");
    const recovery = await consumeLink(
      await emailLink(ownerA.email),
      "http://127.0.0.1:3000/cuenta",
      "recuperación A",
    );
    const changed = await authRequest("/user", {
      method: "PUT",
      token: recovery.access_token,
      body: { password: recoveredPassword },
    });
    expectStatus(changed, 200, "cambiar contraseña");
    ownerA.password = recoveredPassword;
    sessionA = await login(ownerA.email, ownerA.password, "cuenta A recuperada");
    tokenA = sessionA.access_token;

    const confirmB = await confirmUser(ownerB);
    assert.ok(confirmB.access_token);
    sessionB = await login(ownerB.email, ownerB.password, "cuenta B");
    tokenB = sessionB.access_token;
    assert.notEqual(ownerA.id, ownerB.id);
    console.log("SETUP OK: registro, confirmación, login, recuperación y dos cuentas aisladas.");
  } catch (error) {
    console.error(`SETUP FAILED: ${error.message}`);
    process.exit(1);
  }

  await test("un enlace de confirmación no entrega una sesión por segunda vez", async () => {
    const user = await signUp("reuse");
    const link = await emailLink(user.email);
    await consumeLink(link, "http://127.0.0.1:3000/cuenta", "confirmación reutilizada");
    const second = await fetch(link, { redirect: "manual" });
    assert.ok([303, 400, 401, 403, 422].includes(second.status), `segundo uso devolvió ${second.status}`);
    const location = second.headers.get("location") ?? "";
    assert.ok(!/[#?&](access_token|refresh_token)=/.test(location), "el segundo uso entregó una sesión");
  });

  await test("credenciales incorrectas no revelan la causa", async () => {
    const response = await authRequest("/token?grant_type=password", {
      method: "POST",
      body: { email: ownerA.email, password: "Clave.Incorrecta.2026!" },
    });
    expectStatus(response, 400, "credenciales incorrectas");
    expectCode(response, "invalid_credentials", "credenciales incorrectas");
  });

  await test("contraseña corta es rechazada", async () => {
    const response = await authRequest(`/signup?redirect_to=${encodeURIComponent("http://127.0.0.1:3000/cuenta")}`, {
      method: "POST",
      body: { email: `capverse.${runId}.weak@example.invalid`, password: "123" },
    });
    expectStatus(response, 422, "contraseña corta");
    expectCode(response, "weak_password", "contraseña corta");
  });

  await test("recuperación de un correo sin cuenta responde sin enumerar", async () => {
    const response = await authRequest(
      `/recover?redirect_to=${encodeURIComponent("http://127.0.0.1:3000/cuenta")}`,
      { method: "POST", body: { email: `capverse.${runId}.missing@example.invalid` } },
    );
    expectStatus(response, 200, "recuperación desconocida");
  });

  await test("logout revoca el refresh token", async () => {
    const session = await login(ownerB.email, ownerB.password, "logout B");
    const refreshBefore = await authRequest("/token?grant_type=refresh_token", {
      method: "POST",
      body: { refresh_token: session.refresh_token },
    });
    expectStatus(refreshBefore, 200, "refresh antes de logout");
    assert.ok(refreshBefore.data?.access_token);

    const logout = await authRequest("/logout", { method: "POST", token: refreshBefore.data.access_token });
    expectStatus(logout, [200, 204], "logout");

    const refreshAfter = await authRequest("/token?grant_type=refresh_token", {
      method: "POST",
      body: { refresh_token: refreshBefore.data.refresh_token },
    });
    assert.ok(refreshAfter.status >= 400, `refresh tras logout devolvió ${refreshAfter.status}`);
  });

  await test("la sesión persiste al recrear el cliente (simulación de recarga)", async () => {
    const stored = new Map();
    const storage = {
      getItem: (storageKey) => stored.get(storageKey) ?? null,
      setItem: (storageKey, value) => { stored.set(storageKey, value); },
      removeItem: (storageKey) => { stored.delete(storageKey); },
    };
    const options = {
      auth: { storage, persistSession: true, autoRefreshToken: false, detectSessionInUrl: false, flowType: "implicit" },
    };
    const first = createClient(api, key, options);
    const signed = await first.auth.signInWithPassword({ email: ownerB.email, password: ownerB.password });
    assert.equal(signed.error, null, `login supabase-js: ${signed.error?.message}`);
    assert.ok(signed.data.session?.access_token);
    const second = createClient(api, key, options);
    const restored = await second.auth.getSession();
    assert.equal(restored.data.session?.user?.id, ownerB.id, "la sesión no se restauró desde el almacenamiento");
    await second.auth.signOut();
    const after = await second.auth.getSession();
    assert.equal(after.data.session, null, "la sesión siguió tras logout");
  });

  await test("el token manipulado es rechazado", async () => {
    const parts = tokenA.split(".");
    const payload = parts[1];
    const index = Math.floor(payload.length / 2);
    const replacement = payload[index] === "a" ? "b" : "a";
    parts[1] = `${payload.slice(0, index)}${replacement}${payload.slice(index + 1)}`;
    const response = await restRequest("capverse_orders?select=id&limit=1", { token: parts.join(".") });
    expectStatus(response, 401, "token manipulado");
  });

  await test("CORS permite el origen local de la web", async () => {
    const response = await authRequest("/settings", { headers: { Origin: "http://127.0.0.1:3000" } });
    expectStatus(response, 200, "CORS auth");
    const origin = response.headers.get("access-control-allow-origin");
    assert.ok(origin === "*" || origin?.includes("127.0.0.1:3000"), `CORS devolvió ${origin ?? "sin cabecera"}`);
  });

  await test("un redirect no autorizado no se honra", async () => {
    const user = await signUp("redirect", "https://evil.example/cuenta");
    const link = await emailLink(user.email);
    const session = await consumeLink(link, "http://127.0.0.1:3000", "redirect no autorizado");
    assert.notEqual(session.redirect, "https://evil.example/cuenta");
    assert.ok(session.redirect.startsWith("http://127.0.0.1:3000"), `retorno inesperado: ${session.redirect}`);
  });

  await test("el esquema móvil capverse:// es un redirect permitido en local", async () => {
    const user = await signUp("mobile", "capverse://cuenta");
    const link = await emailLink(user.email);
    const session = await consumeLink(link, "capverse://cuenta", "deep link móvil");
    assert.equal(session.redirect, "capverse://cuenta");
  });

  await test("catálogo público: seis productos, dieciocho variantes y precios por SKU", async () => {
    const products = await readCatalogue();
    assert.equal(products.length, 6);
    const variants = variantsOf(products);
    assert.equal(variants.length, 18);
    const prices = [...new Set(variants.map((variant) => variant.unitPriceCop))].sort((left, right) => left - right);
    assert.deepEqual(prices, [30000, 45000, 55000, 65000, 85000, 110000]);
    assert.ok(variants.every((variant) => /^[a-z0-9-]{1,64}$/.test(variant.id)));
    assert.ok(variants.every((variant) => typeof variant.disponible === "boolean"));
    assert.ok(variants.every((variant) => Number.isSafeInteger(variant.stock) && variant.stock >= 0));
    assert.equal(stockOf(products, "midnight-profond"), 0);
    assert.equal(variantsOf(products).find((variant) => variant.id === "midnight-profond")?.disponible, false);
  });

  await test("el inventario no es legible directamente", async () => {
    const anonymous = await restRequest("capverse_inventory?select=sku&limit=1");
    expectStatus(anonymous, [401, 403], "inventario anónimo");
    const authenticated = await restRequest("capverse_inventory?select=sku&limit=1", { token: tokenA });
    expectStatus(authenticated, [401, 403], "inventario autenticado");
  });

  await test("RLS: anónimo no lee perfiles, preferencias, diseños ni pedidos", async () => {
    for (const table of ["capverse_profiles", "capverse_preferences", "capverse_designs", "capverse_orders"]) {
      const response = await restRequest(`${table}?select=*&limit=1`);
      expectStatus(response, [401, 403], `${table} anónimo`);
    }
    const products = await restRequest("capverse_products?select=id&limit=10");
    expectStatus(products, 200, "productos anónimos");
    assert.equal(products.data.length, 6);
  });

  await test("perfil: escritura propia y lectura ajena bloqueada", async () => {
    const created = await restRequest("capverse_profiles", {
      method: "POST",
      token: tokenA,
      headers: { Prefer: "resolution=merge-duplicates,return=representation" },
      body: { owner: ownerA.id, display_name: "Cuenta A" },
    });
    expectStatus(created, 201, "perfil A creado");
    assert.equal(created.data[0].display_name, "Cuenta A");

    const foreignRead = await restRequest(`capverse_profiles?select=owner,display_name&owner=eq.${ownerA.id}`, { token: tokenB });
    expectStatus(foreignRead, 200, "perfil ajeno");
    assert.deepEqual(foreignRead.data, []);

    const foreignInsert = await restRequest("capverse_profiles", {
      method: "POST",
      token: tokenB,
      body: { owner: ownerA.id, display_name: "Intruso" },
    });
    expectStatus(foreignInsert, 403, "inserción ajena");
    expectCode(foreignInsert, "42501", "inserción ajena");

    const foreignUpdate = await restRequest(`capverse_profiles?owner=eq.${ownerA.id}`, {
      method: "PATCH",
      token: tokenB,
      headers: { Prefer: "return=representation" },
      body: { display_name: "Intruso" },
    });
    expectStatus(foreignUpdate, [200, 204], "actualización ajena");
    const ownRead = await restRequest(`capverse_profiles?select=display_name&owner=eq.${ownerA.id}`, { token: tokenA });
    expectStatus(ownRead, 200, "perfil A tras intento ajeno");
    assert.equal(ownRead.data[0].display_name, "Cuenta A");

    const tooLong = await restRequest("capverse_profiles", {
      method: "POST",
      token: tokenA,
      headers: { Prefer: "resolution=merge-duplicates" },
      body: { owner: ownerA.id, display_name: "x".repeat(81) },
    });
    expectStatus(tooLong, 400, "perfil demasiado largo");
  });

  await test("preferencias: respaldo propio, lectura ajena bloqueada y escritura directa revocada", async () => {
    const merged = await rpc("capverse_merge_preferences", {
      favorite_ids: ["urban-001", "urban-002"],
      cart_items: { "urban-noir": 2 },
    }, tokenA);
    expectStatus(merged, [200, 204], "merge A");

    const own = await restRequest(`capverse_preferences?select=favorites,cart&owner=eq.${ownerA.id}`, { token: tokenA });
    expectStatus(own, 200, "preferencias A");
    assert.equal(own.data.length, 1);
    assert.deepEqual([...own.data[0].favorites].sort(), ["urban-001", "urban-002"]);
    assert.equal(own.data[0].cart["urban-noir"], 2);

    const foreign = await restRequest(`capverse_preferences?select=*&owner=eq.${ownerA.id}`, { token: tokenB });
    expectStatus(foreign, 200, "preferencias ajenas");
    assert.deepEqual(foreign.data, []);

    const direct = await restRequest(`capverse_preferences?owner=eq.${ownerA.id}`, {
      method: "PATCH",
      token: tokenA,
      body: { cart: { "urban-noir": 9 } },
    });
    expectStatus(direct, [401, 403], "escritura directa de preferencias");

    const invalidQuantity = await rpc("capverse_merge_preferences", { favorite_ids: [], cart_items: { "urban-noir": 11 } }, tokenA);
    expectStatus(invalidQuantity, 400, "cantidad inválida");
    expectCode(invalidQuantity, "22023", "cantidad inválida");

    const unknownFavorite = await rpc("capverse_merge_preferences", { favorite_ids: ["no-existe"], cart_items: {} }, tokenA);
    expectStatus(unknownFavorite, 400, "favorito inválido");
    expectCode(unknownFavorite, "22023", "favorito inválido");

    const unknownSku = await rpc("capverse_merge_preferences", { favorite_ids: [], cart_items: { "no-existe": 1 } }, tokenA);
    expectStatus(unknownSku, 400, "SKU inválido");
    expectCode(unknownSku, "22023", "SKU inválido");

    const tooManyFavorites = await rpc("capverse_merge_preferences", {
      favorite_ids: Array.from({ length: 101 }, () => "urban-001"),
      cart_items: {},
    }, tokenA);
    expectStatus(tooManyFavorites, 400, "demasiados favoritos");
    expectCode(tooManyFavorites, "22023", "demasiados favoritos");
  });

  await test("preferencias: dos dispositivos concurrentes se combinan sin perder datos", async () => {
    const [first, second] = await Promise.all([
      rpc("capverse_merge_preferences", { favorite_ids: ["urban-003"], cart_items: { "urban-noir": 3 } }, tokenA),
      rpc("capverse_merge_preferences", { favorite_ids: ["urban-004"], cart_items: { "urban-noir": 1, "urban-carbon": 1 } }, tokenA),
    ]);
    expectStatus(first, [200, 204], "merge concurrente 1");
    expectStatus(second, [200, 204], "merge concurrente 2");
    const own = await restRequest(`capverse_preferences?select=favorites,cart&owner=eq.${ownerA.id}`, { token: tokenA });
    expectStatus(own, 200, "preferencias combinadas");
    const favorites = new Set(own.data[0].favorites);
    for (const id of ["urban-001", "urban-002", "urban-003", "urban-004"]) assert.ok(favorites.has(id), `falta ${id}`);
    assert.equal(own.data[0].cart["urban-noir"], 3);
    assert.equal(own.data[0].cart["urban-carbon"], 1);
  });

  await test("preferencias: la sesión nueva recupera el respaldo", async () => {
    const session = await login(ownerA.email, ownerA.password, "A nuevo dispositivo");
    const restored = await restRequest(`capverse_preferences?select=favorites,cart&owner=eq.${ownerA.id}`, { token: session.access_token });
    expectStatus(restored, 200, "respaldo recuperado");
    assert.ok(restored.data[0].favorites.includes("urban-001"));
    assert.equal(restored.data[0].cart["urban-noir"], 3);
  });

  await test("diseños: guardado, revisión incremental e idempotencia", async () => {
    const designId = randomUUID();
    const firstDesign = {
      schema: 1,
      productId: "urban-001",
      versionModelo: "urban-pilot-v1",
      id: designId,
      name: "Diseño local A",
      updated: new Date(Date.now() - 2000).toISOString(),
    };
    const first = await rpc("capverse_save_design_versioned", { design: firstDesign, expected_revision: 0 }, tokenA);
    expectStatus(first, 200, "diseño inicial");
    assert.equal(first.data, 1);

    const repeat = await rpc("capverse_save_design_versioned", { design: firstDesign, expected_revision: 0 }, tokenA);
    expectStatus(repeat, 200, "diseño repetido");
    assert.equal(repeat.data, 1);

    const secondDesign = { ...firstDesign, name: "Diseño local A v2", updated: new Date().toISOString() };
    const second = await rpc("capverse_save_design_versioned", { design: secondDesign, expected_revision: 1 }, tokenA);
    expectStatus(second, 200, "diseño actualizado");
    assert.equal(second.data, 2);

    const staleDesign = { ...secondDesign, name: "Diseño en conflicto" };
    const stale = await rpc("capverse_save_design_versioned", { design: staleDesign, expected_revision: 0 }, tokenA);
    // PostgREST maps the custom 40001 SQLSTATE to HTTP 500; the client still keys on the code.
    expectStatus(stale, [400, 500], "revisión obsoleta");
    expectCode(stale, "40001", "revisión obsoleta");

    const older = { ...secondDesign, name: "Diseño viejo", updated: new Date(Date.now() - 60000).toISOString() };
    const olderSave = await rpc("capverse_save_design_versioned", { design: older, expected_revision: 2 }, tokenA);
    expectStatus(olderSave, [400, 500], "diseño más antiguo");
    expectCode(olderSave, "40001", "diseño más antiguo");

    const own = await restRequest(`capverse_designs?select=design_id,document,revision&owner=eq.${ownerA.id}`, { token: tokenA });
    expectStatus(own, 200, "diseños A");
    assert.equal(own.data.length, 1);
    assert.equal(own.data[0].revision, 2);
    assert.equal(own.data[0].document.name, "Diseño local A v2");
    assert.equal(own.data[0].design_id, designId);
  });

  await test("diseños: validación de contrato y versiones de modelo", async () => {
    const valid = {
      schema: 1,
      productId: "urban-001",
      versionModelo: "urban-pilot-v1",
      id: randomUUID(),
      name: "Contrato",
      updated: new Date().toISOString(),
    };
    for (const [label, changes, expectedCode] of [
      ["schema", { schema: 2 }, "22023"],
      ["producto", { productId: "urban-999" }, "22023"],
      ["modelo", { versionModelo: "otro-modelo" }, "22023"],
      ["nombre", { name: "" }, "22023"],
      // The versioned function casts the id for its advisory lock before the shared validation.
      // It is still rejected, but PostgreSQL reports 22P02 instead of 22023.
      ["id", { id: "no-es-uuid" }, "22P02"],
      // The timestamp cast runs after validation and PostgreSQL reports 22007.
      ["timestamp", { updated: "no-es-fecha" }, "22007"],
    ]) {
      const response = await rpc("capverse_save_design_versioned", { design: { ...valid, ...changes }, expected_revision: 0 }, tokenA);
      expectStatus(response, 400, `diseño inválido: ${label}`);
      assert.equal(response.data?.code, expectedCode, `diseño inválido: ${label}`);
    }
  });

  await test("diseños: aislamiento y prohibición de insertar directamente", async () => {
    const designId = randomUUID();
    const design = {
      schema: 1,
      productId: "urban-001",
      versionModelo: "urban-pilot-v1",
      id: designId,
      name: "Copia B",
      updated: new Date().toISOString(),
    };
    const saved = await rpc("capverse_save_design_versioned", { design, expected_revision: 0 }, tokenB);
    expectStatus(saved, 200, "diseño B");
    assert.equal(saved.data, 1);

    const ownB = await restRequest(`capverse_designs?select=design_id&owner=eq.${ownerB.id}`, { token: tokenB });
    expectStatus(ownB, 200, "diseños B");
    assert.equal(ownB.data.length, 1);

    const foreign = await restRequest(`capverse_designs?select=design_id&owner=eq.${ownerA.id}`, { token: tokenB });
    expectStatus(foreign, 200, "diseños ajenos");
    assert.deepEqual(foreign.data, []);

    const direct = await restRequest("capverse_designs", {
      method: "POST",
      token: tokenB,
      body: { owner: ownerB.id, design_id: randomUUID(), updated_at: new Date().toISOString(), document: design },
    });
    expectStatus(direct, [401, 403], "inserción directa de diseño");
  });

  await test("pedidos: anónimo no puede ejecutar la reserva", async () => {
    anonPlaceOrder = await rpc("capverse_place_order", {
      request_id: randomUUID(),
      lines: [{ sku: "urban-noir", quantity: 1, quote: 30000 }],
    });
    expectStatus(anonPlaceOrder, [401, 403], "reserva anónima");
  });

  await test("pedidos: stock agotado se bloquea sin crear pedido", async () => {
    resetOrderState();
    const before = await restRequest(`capverse_orders?select=id&owner=eq.${ownerA.id}`, { token: tokenA });
    expectStatus(before, 200, "pedidos A antes");
    const response = await rpc("capverse_place_order", {
      request_id: randomUUID(),
      lines: [{ sku: "midnight-profond", quantity: 1, quote: 55000 }],
    }, tokenA);
    expectStatus(response, 400, "stock agotado");
    expectCode(response, "P0001", "stock agotado");
    const after = await restRequest(`capverse_orders?select=id&owner=eq.${ownerA.id}`, { token: tokenA });
    expectStatus(after, 200, "pedidos A después");
    assert.equal(after.data.length, before.data.length);
    const catalogue = await readCatalogue(tokenA);
    assert.equal(stockOf(catalogue, "midnight-profond"), 0);
  });

  await test("pedidos: cotización manipulada se rechaza y no descuenta stock", async () => {
    const catalogue = await readCatalogue(tokenA);
    const before = stockOf(catalogue, "urban-carbon");
    const response = await rpc("capverse_place_order", {
      request_id: randomUUID(),
      lines: [{ sku: "urban-carbon", quantity: 1, quote: 29999 }],
    }, tokenA);
    // PostgREST maps the custom P0002 SQLSTATE to HTTP 500, while P0001 maps to 400.
    // Clients classify by error.code, so the price-specific message is preserved.
    expectStatus(response, [400, 500], "precio manipulado");
    expectCode(response, "P0002", "precio manipulado");
    const after = await readCatalogue(tokenA);
    assert.equal(stockOf(after, "urban-carbon"), before);
  });

  await test("pedidos: cantidades y payloads inválidos se rechazan antes de reservar", async () => {
    const cases = [
      { label: "vacío", lines: [] },
      { label: "cantidad 0", lines: [{ sku: "urban-noir", quantity: 0, quote: 30000 }] },
      { label: "cantidad 11", lines: [{ sku: "urban-noir", quantity: 11, quote: 30000 }] },
      { label: "sin cotización", lines: [{ sku: "urban-noir", quantity: 1 }] },
      { label: "SKU inválido", lines: [{ sku: "URBAN NOIR", quantity: 1, quote: 30000 }] },
      { label: "duplicado > 10", lines: [
        { sku: "urban-noir", quantity: 6, quote: 30000 },
        { sku: "urban-noir", quantity: 6, quote: 30000 },
      ] },
      { label: "más de 18 líneas", lines: Array.from({ length: 19 }, () => ({ sku: "urban-noir", quantity: 1, quote: 30000 })) },
    ];
    for (const item of cases) {
      const response = await rpc("capverse_place_order", { request_id: randomUUID(), lines: item.lines }, tokenA);
      expectStatus(response, 400, `payload ${item.label}`);
      assert.equal(response.data?.code, "22023", `payload ${item.label}: código ${response.data?.code}`);
    }
  });

  await test("pedidos: reserva confirmada, total y snapshot correctos", async () => {
    resetOrderState();
    const requestId = randomUUID();
    const response = await rpc("capverse_place_order", {
      request_id: requestId,
      lines: [
        { sku: "urban-noir", quantity: 2, quote: 30000 },
        { sku: "luxury-profond", quantity: 1, quote: 45000 },
      ],
    }, tokenA);
    expectStatus(response, 200, "reserva confirmada");
    assert.match(response.data, /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
    orderA.push(response.data);

    const orders = await restRequest(`capverse_orders?select=id,owner,request_id,total_cop,items,status&owner=eq.${ownerA.id}`, { token: tokenA });
    expectStatus(orders, 200, "pedido A");
    const order = orders.data.find((candidate) => candidate.id === response.data);
    assert.ok(order, "el pedido no aparece en el historial");
    assert.equal(order.owner, ownerA.id);
    assert.equal(order.request_id, requestId);
    assert.equal(order.total_cop, 105000);
    assert.equal(order.status, "registered");
    assert.equal(order.items.length, 2);
    assert.deepEqual(
      order.items.map((item) => `${item.sku}:${item.quantity}:${item.unit_price_cop}`).sort(),
      ["luxury-profond:1:45000", "urban-noir:2:30000"],
    );
    assert.ok(order.items.every((item) => typeof item.name === "string" && item.name.length > 0));

    const catalogue = await readCatalogue(tokenA);
    assert.equal(stockOf(catalogue, "urban-noir"), 6);
    assert.equal(stockOf(catalogue, "luxury-profond"), 3);
  });

  await test("pedidos: reintento con el mismo request_id es idempotente", async () => {
    const requestId = orderA[0] && (await restRequest(`capverse_orders?select=request_id&id=eq.${orderA[0]}`, { token: tokenA })).data[0].request_id;
    assert.ok(requestId, "no se encontró el request_id de la reserva");
    const response = await rpc("capverse_place_order", {
      request_id: requestId,
      lines: [
        { sku: "urban-noir", quantity: 2, quote: 30000 },
        { sku: "luxury-profond", quantity: 1, quote: 45000 },
      ],
    }, tokenA);
    expectStatus(response, 200, "reintento idempotente");
    assert.equal(response.data, orderA[0]);
    const catalogue = await readCatalogue(tokenA);
    assert.equal(stockOf(catalogue, "urban-noir"), 6);
    assert.equal(stockOf(catalogue, "luxury-profond"), 3);
    const count = await restRequest(`capverse_orders?select=id&owner=eq.${ownerA.id}`, { token: tokenA });
    expectStatus(count, 200, "conteo de pedidos");
    assert.equal(count.data.length, 1);
  });

  await test("pedidos: dos reintentos concurrentes reservan una sola vez", async () => {
    const requestId = randomUUID();
    const lines = [{ sku: "urban-carbon", quantity: 1, quote: 30000 }];
    const before = stockOf(await readCatalogue(tokenA), "urban-carbon");
    const [first, second] = await Promise.all([
      rpc("capverse_place_order", { request_id: requestId, lines }, tokenA),
      rpc("capverse_place_order", { request_id: requestId, lines }, tokenA),
    ]);
    expectStatus(first, 200, "concurrente 1");
    expectStatus(second, 200, "concurrente 2");
    assert.equal(first.data, second.data);
    const after = stockOf(await readCatalogue(tokenA), "urban-carbon");
    assert.equal(after, before - 1);
    orderA.push(first.data);
  });

  await test("pedidos: stock insuficiente no reserva parcialmente", async () => {
    const catalogue = await readCatalogue(tokenA);
    const stock = stockOf(catalogue, "urban-carbon");
    const response = await rpc("capverse_place_order", {
      request_id: randomUUID(),
      lines: [{ sku: "urban-carbon", quantity: stock + 1, quote: 30000 }],
    }, tokenA);
    if (stock + 1 <= 10) {
      expectStatus(response, 400, "stock insuficiente");
      expectCode(response, "P0001", "stock insuficiente");
      assert.equal(stockOf(await readCatalogue(tokenA), "urban-carbon"), stock);
    } else {
      expectStatus(response, 400, "stock insuficiente");
      assert.equal(stockOf(await readCatalogue(tokenA), "urban-carbon"), stock);
    }
  });

  await test("pedidos: concurrencia de dos cuentas por la última unidad", async () => {
    const before = stockOf(await readCatalogue(tokenA), "gold-plata");
    assert.equal(before, 1, "la prueba de última unidad requiere stock 1; reinicia las fixtures locales");
    const requestA = randomUUID();
    const requestB = randomUUID();
    const lines = [{ sku: "gold-plata", quantity: 1, quote: 85000 }];
    const [a, b] = await Promise.all([
      rpc("capverse_place_order", { request_id: requestA, lines }, tokenA),
      rpc("capverse_place_order", { request_id: requestB, lines }, tokenB),
    ]);
    const successes = [a, b].filter((response) => response.status === 200);
    const failures = [a, b].filter((response) => response.status === 400);
    assert.equal(successes.length, 1, "debe ganar exactamente una cuenta");
    assert.equal(failures.length, 1, "la otra cuenta debe recibir rechazo");
    assert.equal(failures[0].data?.code, "P0001");
    assert.equal(stockOf(await readCatalogue(tokenA), "gold-plata"), 0);
    if (a.status === 200) orderA.push(a.data);
    else orderB.push(b.data);
  });

  await test("pedidos: historial y detalle están aislados por propietario", async () => {
    const historyA = await restRequest(`capverse_orders?select=id,owner,total_cop,items,status&owner=eq.${ownerA.id}&order=created_at.asc`, { token: tokenA });
    expectStatus(historyA, 200, "historial A");
    assert.ok(historyA.data.length >= 2);
    assert.ok(historyA.data.every((order) => order.owner === ownerA.id));
    assert.ok(historyA.data.every((order) => order.status === "registered"));
    assert.ok(historyA.data.every((order) => order.total_cop === order.items.reduce((sum, item) => sum + item.quantity * item.unit_price_cop, 0)));

    const historyB = await restRequest(`capverse_orders?select=id,owner&owner=eq.${ownerB.id}`, { token: tokenB });
    expectStatus(historyB, 200, "historial B");
    assert.ok(historyB.data.every((order) => order.owner === ownerB.id));
    const idsA = new Set(historyA.data.map((order) => order.id));
    assert.ok(historyB.data.every((order) => !idsA.has(order.id)));

    const foreignRead = await restRequest(`capverse_orders?select=id&id=eq.${orderA[0]}`, { token: tokenB });
    expectStatus(foreignRead, 200, "detalle ajeno");
    assert.deepEqual(foreignRead.data, []);

    if (orderB[0]) {
      const reverse = await restRequest(`capverse_orders?select=id&id=eq.${orderB[0]}`, { token: tokenA });
      expectStatus(reverse, 200, "detalle inverso");
      assert.deepEqual(reverse.data, []);
    }
  });

  await test("pedidos: escritura directa en la tabla está prohibida", async () => {
    const insert = await restRequest("capverse_orders", {
      method: "POST",
      token: tokenA,
      body: { owner: ownerA.id, request_id: randomUUID(), total_cop: 1, items: [] },
    });
    expectStatus(insert, [401, 403], "inserción directa de pedido");
    const update = await restRequest(`capverse_orders?id=eq.${orderA[0]}`, {
      method: "PATCH",
      token: tokenA,
      body: { status: "fulfilled" },
    });
    expectStatus(update, [401, 403], "actualización directa de pedido");
  });

  await test("pedidos: un fallo no altera el carrito respaldado", async () => {
    const merged = await rpc("capverse_merge_preferences", {
      favorite_ids: [],
      cart_items: { "midnight-profond": 1 },
    }, tokenA);
    expectStatus(merged, [200, 204], "carrito previo al fallo");
    const before = await restRequest(`capverse_preferences?select=cart&owner=eq.${ownerA.id}`, { token: tokenA });
    expectStatus(before, 200, "carrito antes");
    const failed = await rpc("capverse_place_order", {
      request_id: randomUUID(),
      lines: [{ sku: "midnight-profond", quantity: 1, quote: 55000 }],
    }, tokenA);
    expectStatus(failed, 400, "checkout fallido");
    expectCode(failed, "P0001", "checkout fallido");
    const after = await restRequest(`capverse_preferences?select=cart&owner=eq.${ownerA.id}`, { token: tokenA });
    expectStatus(after, 200, "carrito después");
    assert.deepEqual(after.data[0].cart, before.data[0].cart);
  });

  await test("pedidos: el servidor no borra el respaldo del carrito tras confirmar", async () => {
    const merged = await rpc("capverse_merge_preferences", {
      favorite_ids: [],
      cart_items: { "urban-noir": 1 },
    }, tokenA);
    expectStatus(merged, [200, 204], "carrito previo a la compra");
    const before = await restRequest(`capverse_preferences?select=cart&owner=eq.${ownerA.id}`, { token: tokenA });
    expectStatus(before, 200, "carrito antes de comprar");
    const response = await rpc("capverse_place_order", {
      request_id: randomUUID(),
      lines: [{ sku: "urban-noir", quantity: 1, quote: 30000 }],
    }, tokenA);
    expectStatus(response, 200, "compra de una unidad");
    const after = await restRequest(`capverse_preferences?select=cart&owner=eq.${ownerA.id}`, { token: tokenA });
    expectStatus(after, 200, "carrito después de comprar");
    // This documents a known limitation: the backup API only merges, it cannot lower a quantity.
    assert.deepEqual(after.data[0].cart, before.data[0].cart);
    orderA.push(response.data);
  });

  console.log("\nResumen de pruebas locales");
  console.log(`Total: ${results.length} | Correctas: ${results.length - failures} | Fallidas: ${failures}`);
  for (const result of results.filter((item) => !item.ok)) console.log(`- ${result.name}: ${result.message}`);
  process.exit(failures ? 1 : 0);
}

await main();
