import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import ts from "typescript";

const source = await readFile(
  new URL("../src/features/designs/design-sync.ts", import.meta.url),
  "utf8",
);
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 },
});
const sourceUrl = `data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`;
const {
  canApplyDesignSync,
  createRemoteDesignId,
  designSyncErrorMessage,
  fetchRemoteDesigns,
  fromWebDesign,
  mergeRestoredDesigns,
  planDesignBackup,
  planDesignRestore,
  saveVersionedDesign,
  toWebDesign,
} = await import(sourceUrl);

const context = {
  productId: "urban-001",
  modelVersion: "urban-pilot-v1",
  capSlug: "urban-cap-classic",
  capName: "Urban Cap Classic",
  defaultEmbroideryColor: "#DBF88A",
  finishes: [
    { id: "noir", name: "Noir", hex: "#050505", tintOpacity: 0 },
    { id: "oliva", name: "Oliva", hex: "#68743F", tintOpacity: 0.4 },
  ],
};

function localDesign(overrides = {}) {
  return {
    id: "design-local-1",
    capSlug: context.capSlug,
    capName: context.capName,
    finishId: "oliva",
    finishName: "Oliva",
    finishHex: "#68743F",
    embroidery: "CV",
    embroideryColor: "#DBF88A",
    patch: false,
    createdAt: "2026-01-01T10:00:00.000Z",
    updatedAt: "2026-01-02T10:00:00.000Z",
    ...overrides,
  };
}

function remoteDocument(local = localDesign(), id = "550e8400-e29b-41d4-a716-446655440000") {
  return toWebDesign(local, id, context).value;
}

function mockClient({ rows = [], rpcResponses = [], selectError = null } = {}) {
  const calls = [];
  const query = {
    select(columns) {
      calls.push(["select", columns]);
      return query;
    },
    eq(field, value) {
      calls.push(["eq", field, value]);
      return Promise.resolve({ data: rows, error: selectError });
    },
  };
  return {
    calls,
    client: {
      from(table) {
        calls.push(["from", table]);
        return query;
      },
      async rpc(name, payload) {
        calls.push(["rpc", name, payload]);
        return rpcResponses.shift() ?? { data: 1, error: null };
      },
    },
  };
}

test("round-trips the supported subset without losing embroidery, color, name, or dates", () => {
  const local = localDesign({ designName: "Noche urbana" });
  const converted = toWebDesign(local, "550e8400-e29b-41d4-a716-446655440000", context);

  assert.equal(converted.compatible, true);
  assert.deepEqual(Object.values(converted.value.colores), Array(5).fill("#68743F"));
  const restored = fromWebDesign(converted.value, 3, context);
  assert.equal(restored.compatible, true);
  assert.equal(restored.value.designName, "Noche urbana");
  assert.equal(restored.value.embroidery, "CV");
  assert.equal(restored.value.embroideryColor, "#DBF88A");
  assert.equal(restored.value.createdAt, local.createdAt);
  assert.equal(restored.value.updatedAt, local.updatedAt);
  assert.equal(restored.value.remoteRevision, 3);
});

test("refuses patches, other silhouettes, unrepresentable finishes, and text with line breaks", () => {
  assert.equal(toWebDesign(localDesign({ patch: true }), "550e8400-e29b-41d4-a716-446655440000", context).compatible, false);
  assert.equal(toWebDesign(localDesign({ capSlug: "luxury-mesh-pro" }), "550e8400-e29b-41d4-a716-446655440000", context).compatible, false);
  assert.equal(toWebDesign(localDesign({ finishHex: "#FFFFFF" }), "550e8400-e29b-41d4-a716-446655440000", context).compatible, false);
  assert.equal(toWebDesign(localDesign({ embroidery: "C\nV" }), "550e8400-e29b-41d4-a716-446655440000", context).compatible, false);
});

test("rejects remote per-piece colors, finishes, unsupported text mode, and extra text properties", () => {
  const base = remoteDocument();
  const splitColor = structuredClone(base);
  splitColor.colores.visera = "#FFFFFF";
  assert.equal(fromWebDesign(splitColor, 1, context).compatible, false);

  const material = structuredClone(base);
  material.acabados.corona = "cuero";
  assert.equal(fromWebDesign(material, 1, context).compatible, false);

  const unsupportedMode = structuredClone(base);
  unsupportedMode.graphics.text.mode = "iniciales";
  assert.equal(fromWebDesign(unsupportedMode, 1, context).compatible, false);

  const extraTextProperty = structuredClone(base);
  extraTextProperty.graphics.text.shadow = true;
  assert.equal(fromWebDesign(extraTextProperty, 1, context).compatible, false);
});

test("creates valid remote UUIDs and plans a new upload without duplicating remote identities", () => {
  const id = createRemoteDesignId(() => 0.5);
  assert.match(id, /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i);
  const plan = planDesignBackup([localDesign()], [], context, () => id);
  assert.equal(plan.uploads.length, 1);
  assert.equal(plan.uploads[0].remoteId, id);
  assert.equal(plan.uploads[0].expectedRevision, 0);
  assert.equal(plan.conflicts.length, 0);

  const pendingLink = localDesign({ remoteId: plan.uploads[0].remoteId, remoteRevision: 0 });
  const retry = planDesignBackup([pendingLink], [], context, () => "550e8400-e29b-41d4-a716-446655440001");
  assert.equal(retry.uploads[0].remoteId, id);
});

test("adopts identical remote copies canonically and conflicts on a distinct unlinked copy", () => {
  const id = "550e8400-e29b-41d4-a716-446655440000";
  const local = localDesign({ remoteId: id });
  const remote = remoteDocument(local, id);
  Object.keys(remote.colores).forEach((part) => {
    remote.colores[part] = remote.colores[part].toLowerCase();
  });
  const adopted = planDesignBackup([local], [{ document: remote, revision: 4 }], context);
  assert.equal(adopted.adopted[0].metadata.remoteRevision, 4);
  assert.equal(adopted.uploads.length, 0);

  const different = remoteDocument(localDesign({ embroidery: "CAP" }), id);
  const conflict = planDesignBackup([local], [{ document: different, revision: 1 }], context);
  assert.equal(conflict.conflicts.length, 1);
  assert.match(conflict.conflicts[0].reason, /Ya existe/);
});

test("plans versioned updates only from the known revision and blocks concurrent remote edits", () => {
  const id = "550e8400-e29b-41d4-a716-446655440000";
  const local = localDesign({
    remoteId: id,
    remoteRevision: 2,
    remoteUpdatedAt: "2026-01-02T10:00:00.000Z",
    updatedAt: "2026-01-03T10:00:00.000Z",
  });
  const sameRevision = planDesignBackup(
    [local],
    [{ document: remoteDocument(localDesign(), id), revision: 2 }],
    context,
  );
  assert.equal(sameRevision.uploads[0].expectedRevision, 2);

  const newerRemote = planDesignBackup(
    [local],
    [{ document: remoteDocument(localDesign({ embroidery: "WEB" }), id), revision: 3 }],
    context,
  );
  assert.equal(newerRemote.uploads.length, 0);
  assert.equal(newerRemote.conflicts.length, 1);
});

test("restores new designs, preserves unchanged local IDs, and reports concurrent edits", () => {
  const id = "550e8400-e29b-41d4-a716-446655440000";
  const document = remoteDocument(localDesign(), id);
  const fresh = planDesignRestore([], [{ document, revision: 1 }], context);
  assert.equal(fresh.designs.length, 1);
  assert.equal(fresh.designs[0].remoteId, id);

  const existing = localDesign({
    id: "local-kept-id",
    remoteId: id,
    remoteRevision: 1,
    remoteUpdatedAt: document.updated,
  });
  const unchanged = planDesignRestore([existing], [{ document, revision: 1 }], context);
  assert.equal(unchanged.designs[0].id, "local-kept-id");
  assert.equal(unchanged.unchanged, 1);

  const changed = localDesign({
    ...existing,
    embroidery: "MOBILE",
    updatedAt: "2026-01-03T10:00:00.000Z",
  });
  const concurrent = planDesignRestore([changed], [{ document: remoteDocument(localDesign({ embroidery: "WEB" }), id), revision: 2 }], context);
  assert.equal(concurrent.designs.length, 0);
  assert.equal(concurrent.conflicts.length, 1);
});

test("keeps local deletions intact and refuses a restore that would exceed the local limit", () => {
  const id = "550e8400-e29b-41d4-a716-446655440000";
  const local = localDesign({ id: "keep-local" });
  const incoming = localDesign({ id: id, remoteId: id });
  assert.equal(mergeRestoredDesigns([local], [incoming], 1), null);
  const merged = mergeRestoredDesigns([local], [], 1);
  assert.deepEqual(merged, [local]);
});

test("isolates sync by authenticated owner and safely retries a failed versioned write", async () => {
  assert.equal(canApplyDesignSync("user-a", true, "user-a"), true);
  assert.equal(canApplyDesignSync("user-a", true, "user-b"), false);
  assert.equal(canApplyDesignSync("user-a", false, "user-a"), false);

  const failure = { code: "NETWORK_ERROR" };
  const mock = mockClient({ rpcResponses: [{ data: null, error: failure }, { data: 2, error: null }] });
  const document = remoteDocument();
  await assert.rejects(saveVersionedDesign(mock.client, document, 0), (error) => error === failure);
  assert.equal(await saveVersionedDesign(mock.client, document, 0), 2);
  assert.deepEqual(
    mock.calls.filter(([kind]) => kind === "rpc"),
    [
      ["rpc", "capverse_save_design_versioned", { design: document, expected_revision: 0 }],
      ["rpc", "capverse_save_design_versioned", { design: document, expected_revision: 0 }],
    ],
  );
  assert.match(designSyncErrorMessage(new TypeError("private"), "backup"), /Sin conexión/);
  assert.equal(designSyncErrorMessage({ code: "40001" }, "backup").includes("sobrescribieron"), true);
});

test("fetches only the requested owner's remote rows and surfaces query failures", async () => {
  const remote = { document: remoteDocument(), revision: 1 };
  const mock = mockClient({ rows: [remote] });
  assert.deepEqual(await fetchRemoteDesigns(mock.client, "user-a"), [remote]);
  assert.deepEqual(mock.calls, [
    ["from", "capverse_designs"],
    ["select", "document, revision"],
    ["eq", "owner", "user-a"],
  ]);

  const failed = mockClient({ selectError: { code: "PRIVATE" } });
  await assert.rejects(fetchRemoteDesigns(failed.client, "user-a"));
  const malformed = mockClient({ rows: null });
  await assert.rejects(fetchRemoteDesigns(malformed.client, "user-a"), /Invalid remote design list/);
});
