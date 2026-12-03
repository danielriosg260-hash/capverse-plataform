import fs from "node:fs";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
for (const file of [".env.backend-test.local", ".env.local"]) if (fs.existsSync(file)) process.loadEnvFile(file);
const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const credentials = ["A", "B"].map(n => ({ email: process.env[`CAPVERSE_TEST_EMAIL_${n}`], password: process.env[`CAPVERSE_TEST_PASSWORD_${n}`] }));
if (!url || !key || credentials.some(c => !c.email || !c.password) || credentials[0].email === credentials[1].email) {
 console.log("BLOCKED: configura el proyecto de pruebas y dos cuentas distintas en .env.backend-test.local. No se hicieron solicitudes."); process.exit(2);
}
const make = () => createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
const anon = make(), a = make(), b = make();
const clients = [a,b];
function ok(result, label) { assert.equal(result.error, null, label + " failed"); return result.data; }
const ordersOnly = process.argv.includes("--orders-only");
const sku = process.env.CAPVERSE_TEST_ORDER_SKU;
const orderRun = process.env.CAPVERSE_TEST_ORDER_RUN;
if (ordersOnly && (
 process.env.CAPVERSE_ALLOW_TEST_ORDERS !== "true" ||
 !/^[a-z0-9-]{1,64}$/.test(sku ?? "") ||
 !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(orderRun ?? "") ||
 process.argv.includes("--register")
)) {
 console.error("Configura autorización, SKU y UUID v4 de esta ejecución antes de preparar el stock de prueba.");
 process.exit(2);
}

async function checkOrders(sessions) {
 const owner = sessions[0].user.id;
 const lastDigit = parseInt(orderRun.at(-1), 16);
 const requestIds = [0, 1, 2].map(offset => orderRun.slice(0, -1) + ((lastDigit + offset) % 16).toString(16));
 const readOrders = client => client.from("capverse_orders")
  .select("id,owner,request_id,total_cop,items")
  .eq("owner", owner).in("request_id", requestIds);
 const readVariant = async () => ok(await anon.rpc("capverse_catalogue"), "Catalogue")
  .flatMap(product => product.variants).find(variant => variant.id === sku);
 assert.equal(ok(await readOrders(a), "Check fresh run").length, 0);
 const before = await readVariant();
 assert.equal(before?.stock, 2, "El SKU de prueba debe tener exactamente dos unidades asignadas");
 const quote = before.unitPriceCop;
 const lines = [{ sku, quantity: 2, quote }];
 const place = (request_id, items = lines) => a.rpc("capverse_place_order", { request_id, lines: items });
 console.log(JSON.stringify({ owner, sku, requestIds, temporaryStock: before.stock }));

 assert.equal((await place(requestIds[1], [{ ...lines[0], quote: quote === 1 ? 2 : 1 }])).error?.code, "P0002");
 assert.equal((await readVariant()).stock, 2, "El rechazo de precio debe conservar el stock");
 const [first, second] = await Promise.allSettled([place(orderRun), place(orderRun)]);
 assert.equal(first.status, "fulfilled", "Primera solicitud sin respuesta");
 assert.equal(second.status, "fulfilled", "Segunda solicitud sin respuesta");
 const orderId = ok(first.value, "Record order");
 assert.ok(orderId);
 assert.equal(ok(second.value, "Concurrent retry"), orderId);
 assert.equal((await readVariant()).stock, 0, "Reserva única de dos unidades");
 assert.equal(ok(await place(orderRun), "Retry with no stock"), orderId);
 assert.equal((await place(requestIds[2])).error?.code, "P0001");
 assert.equal((await readVariant()).stock, 0, "El rechazo por stock debe conservar el inventario");
 const orders = ok(await readOrders(a), "Read buyer orders");
 assert.equal(orders.length, 1, "Solo debe existir el pedido exitoso");
 const [order] = orders;
 assert.equal(order.id, orderId);
 assert.equal(order.total_cop, quote * 2);
 assert.equal(order.items.length, 1);
 const { sku: storedSku, quantity, unit_price_cop: unitPrice } = order.items[0];
 assert.deepEqual({ storedSku, quantity, unitPrice }, { storedSku: sku, quantity: 2, unitPrice: quote });
 assert.equal(ok(await readOrders(b), "Read from another buyer").length, 0);
 console.log(JSON.stringify({ result: "PASS orders", orderId, unitPriceCop: quote, totalCop: order.total_cop, stockAfter: 0 }));
}

try {
 if (process.argv.includes("--register")) {
  for (let i=0;i<2;i++) ok(await clients[i].auth.signUp(credentials[i]), "Test registration");
  console.log("Registro solicitado para las dos cuentas de prueba. Confirmar los correos antes del resto de pruebas.");
  process.exitCode = 0;
 } else if (ordersOnly) {
  const sessions = [];
  for (let i = 0; i < clients.length; i++) {
   sessions.push(ok(await clients[i].auth.signInWithPassword(credentials[i]), "Test buyer login").session);
  }
  assert.notEqual(sessions[0].user.id, sessions[1].user.id);
  await checkOrders(sessions);
 } else {
  const sessions = [];
  for (let i=0;i<2;i++) sessions.push(ok(await clients[i].auth.signInWithPassword(credentials[i]), "Test login").session);
  assert.notEqual(sessions[0].user.id, sessions[1].user.id);
  const resumed = make();
  ok(await resumed.auth.setSession({ access_token: sessions[0].access_token, refresh_token: sessions[0].refresh_token }), "Session resume");
  assert.equal(ok(await resumed.auth.getUser(), "Persisted identity").user.id, sessions[0].user.id);
  const owner = sessions[0].user.id;
  const profile = ok(await a.from("capverse_profiles").select("display_name").eq("owner",owner).maybeSingle(), "Read profile");
  ok(await a.from("capverse_profiles").upsert({ owner, display_name: "CAPVERSE QA" }), "Edit profile");
  assert.equal(ok(await a.from("capverse_profiles").select("display_name").eq("owner",owner).single(), "Read edited profile").display_name, "CAPVERSE QA");
  assert.equal(ok(await b.from("capverse_profiles").select("owner").eq("owner",owner), "Owner policy").length, 0);
  assert.ok((await b.from("capverse_profiles").upsert({ owner, display_name:"forbidden" })).error, "Cross-owner write must fail");
  if (profile) ok(await a.from("capverse_profiles").upsert({owner,display_name:profile.display_name}), "Restore test profile");
  const catalogue = ok(await anon.rpc("capverse_catalogue"), "Anonymous catalogue");
  assert.equal(catalogue.length, 6);
  assert.ok((await anon.from("capverse_orders").select("id")).error, "Anonymous order read must fail");
  assert.ok((await a.from("capverse_inventory").update({ stock:999 }).eq("sku","urban-noir")).error, "Client stock update must fail");
  assert.equal((await anon.rpc("capverse_place_order",{request_id:randomUUID(),lines:[]})).error?.code,"42501","Anonymous RPC must fail");
  assert.equal((await a.rpc("capverse_place_order",{request_id:randomUUID(),lines:[{sku:"urban-noir",quantity:11,quote:30000}]})).error?.code,"22023","Invalid quantity must fail before reserving");
  assert.equal((await a.rpc("capverse_place_order",{request_id:randomUUID(),lines:[{sku:"qa-unknown-sku",quantity:1,quote:30000}]})).error?.code,"P0001","Unknown SKU must not create orders");
  assert.ok((await a.from("capverse_orders").insert({owner,request_id:randomUUID(),total_cop:1,items:[]})).error,"Direct order insertion must fail");
  assert.ok((await a.from("capverse_designs").update({revision:999}).eq("owner",owner)).error,"Direct revision update must fail");
  assert.equal((await a.rpc("capverse_merge_preferences",{favorite_ids:["unknown-product"],cart_items:{}})).error?.code,"22023","Unknown favorites must fail");
  const merge = args => a.rpc("capverse_merge_preferences",args);
  for (const result of await Promise.all([
   merge({favorite_ids:["urban-001"],cart_items:{"urban-noir":2}}),
   merge({favorite_ids:["urban-002"],cart_items:{"urban-carbon":3,"urban-noir":1}}),
  ])) ok(result,"Concurrent preference backup");
  const prefs = ok(await a.from("capverse_preferences").select("favorites,cart").single(), "Read preferences");
  assert.ok(prefs.favorites.includes("urban-001") && prefs.favorites.includes("urban-002"));
  assert.ok(prefs.cart["urban-noir"]>=2 && prefs.cart["urban-carbon"]>=3);
  for (const table of ["capverse_preferences","capverse_designs","capverse_orders"]) {
   assert.equal(ok(await b.from(table).select("owner").eq("owner",owner), "Cross-owner read").length,0);
  }
  const now = new Date().toISOString();
  const design = { schema:1, id:randomUUID(), productId:"urban-001", versionModelo:"urban-pilot-v1", name:"CAPVERSE QA concurrency", created:now, updated:now,
    colores:{corona:"#313946",visera:"#292f3a",boton:"#313946",cierre:"#313946",costuras:"#606771"}, acabados:{}, graphics:{} };
  const revision=ok(await a.rpc("capverse_save_design_versioned",{design,expected_revision:0}),"Create test design");
  assert.equal(revision,1);
  const results=await Promise.all(["device-a","device-b"].map(name=>a.rpc("capverse_save_design_versioned",{design:{...design,name},expected_revision:revision})));
  assert.equal(results.filter(r=>!r.error).length,1,"Exactly one concurrent edit should succeed");
  assert.equal(results.filter(r=>r.error?.code==="40001").length,1,"A stale edit must surface a conflict");
  const winner=ok(await a.from("capverse_designs").select("document,revision").eq("design_id",design.id).single(),"Read winning design");
  assert.equal(winner.revision,2);
  assert.equal(ok(await a.rpc("capverse_save_design_versioned",{design:winner.document,expected_revision:1}),"Retry identical design"),2);
  for (const client of clients) {
    ok(await client.auth.signOut({scope:"local"}),"Sign out");
    assert.equal(ok(await client.auth.getSession(),"Session after logout").session,null);
    assert.equal((await client.rpc("capverse_merge_preferences",{favorite_ids:[],cart_items:{}})).error?.code,"42501","Signed-out write must fail");
  }
  console.log("PASS remoto: login/logout, restauración de sesión, perfil, rechazos de pedidos, RLS entre propietarios, catálogo público, concurrencia de preferencias y disenos. Recuperación por correo y navegador aún requieren el enlace del buzón.");
 }
} catch (error) {
 console.error("FAIL remoto:", error instanceof assert.AssertionError ? error.message : "Error de conexión o autenticación; no se imprimen credenciales ni respuestas privadas.");
 process.exitCode=1;
} finally {
 for (const client of clients) await client.auth.signOut({ scope:"local" });
}
