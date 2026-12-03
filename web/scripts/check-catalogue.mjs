import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";
import ts from "typescript";
const compiled = { exports: {} };
const caps = ts.transpile(fs.readFileSync("data/caps.ts", "utf8"), { module: ts.ModuleKind.CommonJS });
const capModule = { exports: {} };
vm.runInNewContext(caps, { module: capModule, exports: capModule.exports, require: () => ({ urbanStudio: {} }) });
const local = capModule.exports.caps;
let response, shouldFail = false;
const context = {
 module: compiled, exports: compiled.exports, require: () => ({ caps: local }),
 process: { env: {} }, AbortSignal, TextDecoder, TextEncoder,
 fetch: async () => { if (shouldFail) throw Error("Offline"); return { ok: true, json: async () => response }; },
};
vm.runInNewContext(ts.transpile(fs.readFileSync("data/remote-catalogue.ts", "utf8"), { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }), context);
const { parseCatalogue, loadCatalogue } = compiled.exports;
const rows = local.map(p => ({ product_id: p.id, document: p, variants: p.variantes.map(v => ({ ...v, unitPriceCop: p.precio + 1000, stock: 3 })) }));
assert.equal(parseCatalogue(rows)[0].precio, local[0].precio + 1000);
const distinct = structuredClone(rows); distinct[0].variants[1].unitPriceCop += 5000; distinct[0].variants[0].stock = 0;
assert.equal(parseCatalogue(distinct)[0].variantes[1].unitPriceCop, local[0].precio + 6000);
assert.equal(parseCatalogue(distinct)[0].variantes[0].disponible, false);
const legacy = structuredClone(rows);
legacy[0].document.edicion = Buffer.from(local[0].edicion).toString("latin1");
legacy[0].document.descripcion = "Texto editorial personalizado";
legacy[0].variants[1].nombre = new TextDecoder("windows-1252").decode(new TextEncoder().encode(local[0].variantes[1].nombre));
assert.equal(parseCatalogue(legacy)[0].edicion, local[0].edicion);
assert.equal(parseCatalogue(legacy)[0].descripcion, "Texto editorial personalizado");
assert.equal(parseCatalogue(legacy)[0].variantes[1].nombre, local[0].variantes[1].nombre);
for (const corrupt of [rows.slice(1), [rows[0], ...rows.slice(0,-1)], rows.map((row,i) => i ? row : { ...row, variants: [] }), rows.map((row,i) => i ? row : { ...row, document: {...row.document, imagenes: ["https://untrusted.example/x.png"]} })]) {
 assert.throws(() => parseCatalogue(corrupt));
}
assert.equal((await loadCatalogue()).source, "local");
context.process.env.NEXT_PUBLIC_SUPABASE_URL = "https://test.invalid";
context.process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "public-test";
response = rows;
assert.equal((await loadCatalogue()).source, "remote");
response = [];
assert.equal((await loadCatalogue()).source, "fallback");
shouldFail = true;
assert.equal((await loadCatalogue()).source, "fallback");
console.log("Catalogue adapter passed: price authority per SKU, zero stock, complete snapshot validation, offline recovery. Remote service mocked.");
