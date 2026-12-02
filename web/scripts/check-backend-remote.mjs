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
try {
 if (process.argv.includes("--register")) {
  for (let i=0;i<2;i++) ok(await clients[i].auth.signUp(credentials[i]), "Test registration");
  console.log("Registro solicitado para las dos cuentas de prueba. Confirmar los correos antes del resto de pruebas.");
  process.exitCode = 0;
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
  if (process.env.CAPVERSE_ALLOW_TEST_ORDERS === "true") {
   const sku = process.env.CAPVERSE_TEST_ORDER_SKU;
   const variant = catalogue.flatMap(p=>p.variants).find(v=>v.id===sku);
   assert.ok(variant?.stock>=1,"Set an authorized test SKU with stock");
   const request_id=randomUUID(),lines=[{sku,quantity:1,quote:variant.unitPriceCop}];
   const placed=await Promise.all([a.rpc("capverse_place_order",{request_id,lines}),a.rpc("capverse_place_order",{request_id,lines})]);
   assert.equal(ok(placed[0],"Concurrent order"),ok(placed[1],"Idempotent retry"));
   const after=ok(await anon.rpc("capverse_catalogue"),"Stock after order").flatMap(p=>p.variants).find(v=>v.id===sku);
   assert.equal(after.stock,variant.stock-1);
   assert.equal((await a.rpc("capverse_place_order",{request_id:randomUUID(),lines:[{sku,quantity:1,quote:1}]})).error?.code,after.stock>0?"P0002":"P0001");
   console.log("Pedido de prueba registrado sin cobro; reserva única e idempotencia verificadas.");
  } else console.log("Pedidos remotos omitidos: requieren CAPVERSE_ALLOW_TEST_ORDERS=true y SKU de prueba autorizado.");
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
