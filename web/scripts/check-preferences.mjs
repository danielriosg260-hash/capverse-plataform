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
  async upsert() { throw Error("Unsafe direct upsert"); },
};
const dependencies = {
  "@/data/caps": { caps: [{ id: "urban-001" }, { id: "urban-002" }] },
  "./store": { inventory: new Map([["urban-noir", {}]]), cart: { update: fn => { restored = fn({ "urban-noir": 3 }); } } },
  "../catalogo/favorites": { mergeFavorites: ids => { favorites = ids; } },
  "./supabase": { cloud: () => ({ from: () => chain, rpc: async (name, args) => { assert.equal(name, "capverse_merge_preferences"); uploaded = args; return { error: null }; } }) },
};
const compiledModule = { exports: {} };
vm.runInNewContext(ts.transpile(fs.readFileSync("components/commerce/preferences.ts", "utf8"), { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 }), {
  module: compiledModule, exports: compiledModule.exports, require: name => dependencies[name], localStorage: { getItem: key => storage.get(key) },
});
await compiledModule.exports.syncPreferences("user", false);
assert.equal(uploaded.cart_items["urban-noir"], 2);
assert.equal(uploaded.cart_items.bad, undefined);
assert.equal(uploaded.favorite_ids.length, 1);
await compiledModule.exports.syncPreferences("user", true);
assert.equal(restored["urban-noir"], 3);
assert.equal(favorites.length, 2);
storage.set("capverse:carrito", "invalid JSON");
await compiledModule.exports.syncPreferences("user", false);
assert.equal(Object.keys(uploaded.cart_items).length, 0);
console.log("Mock client test passed: atomic RPC only, corrupt storage tolerated, restore preserves newer local quantities. Does not validate PostgreSQL concurrency.");
