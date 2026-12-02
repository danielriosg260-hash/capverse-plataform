import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";
import ts from "typescript";

const storage = new Map([["capverse:favoritos", '["urban-001"]'], ["capverse:carrito", '{"urban-noir":2}']]);
let restored, uploaded, favorites;
const chain = {
  select() { return this; },
  eq() { return this; },
  async maybeSingle() { return { data: { favorites: ["urban-001", "urban-002", "bad"], cart: { "urban-noir": 1, bad: 9 } } }; },
  async upsert(value) { uploaded = value; return { error: null }; },
};
const dependencies = {
  "@/data/caps": { caps: [{ id: "urban-001" }, { id: "urban-002" }] },
  "./store": { inventory: new Map([["urban-noir", {}]]), cart: { update: fn => { restored = fn({ "urban-noir": 3 }); } } },
  "../catalogo/favorites": { mergeFavorites: ids => { favorites = ids; } },
  "./supabase": { cloud: () => ({ from: () => chain }) },
};
const compiledModule = { exports: {} };
vm.runInNewContext(ts.transpile(fs.readFileSync("components/commerce/preferences.ts", "utf8"), { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 }), {
  module: compiledModule, exports: compiledModule.exports, require: name => dependencies[name], localStorage: { getItem: key => storage.get(key) },
});
await compiledModule.exports.syncPreferences("user", false);
assert.equal(uploaded.cart["urban-noir"], 2);
assert.equal(uploaded.cart.bad, undefined);
assert.equal(uploaded.favorites.length, 2);
await compiledModule.exports.syncPreferences("user", true);
assert.equal(restored["urban-noir"], 3);
assert.equal(favorites.length, 2);
console.log("Mock service test passed. Merge rejects unknown IDs, deduplicates and preserves larger local quantities.");
