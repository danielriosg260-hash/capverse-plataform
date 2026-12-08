import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import ts from "typescript";

const source = await readFile(
  new URL("../src/features/preferences/preferences-sync.ts", import.meta.url),
  "utf8",
);
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 },
});
const sourceUrl = `data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`;
const {
  backupPreferences,
  canApplyPreferences,
  fetchRemotePreferences,
  mergePreferenceSnapshots,
  normalizePreferenceSnapshot,
  preferencesErrorMessage,
} = await import(sourceUrl);

const productIds = new Set(["urban-001", "urban-002"]);
const skus = new Set(["urban-noir", "urban-carbon"]);

function mockClient({ rpcResponses = [], selectResponse = { data: null, error: null } } = {}) {
  const calls = [];
  const query = {
    select(columns) {
      calls.push(["select", columns]);
      return query;
    },
    eq(field, value) {
      calls.push(["eq", field, value]);
      return query;
    },
    async maybeSingle() {
      calls.push(["maybeSingle"]);
      return selectResponse;
    },
  };
  return {
    calls,
    client: {
      async rpc(name, payload) {
        calls.push(["rpc", name, payload]);
        return rpcResponses.shift() ?? { error: null };
      },
      from(table) {
        calls.push(["from", table]);
        return query;
      },
    },
  };
}

test("normalizes known favorites and valid per-SKU quantities without duplicates", () => {
  assert.deepEqual(
    normalizePreferenceSnapshot(
      ["urban-001", "urban-001", "unknown"],
      { "urban-noir": 2, "urban-carbon": 11, "unknown-sku": 1, bad: 0 },
      productIds,
      skus,
    ),
    { favorites: ["urban-001"], cart: { "urban-noir": 2 } },
  );
});

test("merges favorites by union and cart quantities by maximum, idempotently", () => {
  const local = {
    favorites: ["urban-001"],
    cart: { "urban-noir": 2, "urban-carbon": 4 },
  };
  const remote = {
    favorites: ["urban-001", "urban-002"],
    cart: { "urban-noir": 5 },
  };

  const merged = mergePreferenceSnapshots(local, remote);
  assert.deepEqual(merged, {
    favorites: ["urban-001", "urban-002"],
    cart: { "urban-noir": 5, "urban-carbon": 4 },
  });
  assert.deepEqual(mergePreferenceSnapshots(merged, remote), merged);
});

test("serialized concurrent merges are order-independent and never sum quantities", () => {
  const base = { favorites: [], cart: { "urban-noir": 1 } };
  const deviceA = { favorites: ["urban-001"], cart: { "urban-noir": 3 } };
  const deviceB = { favorites: ["urban-002"], cart: { "urban-noir": 2 } };

  const aThenB = mergePreferenceSnapshots(mergePreferenceSnapshots(base, deviceA), deviceB);
  const bThenA = mergePreferenceSnapshots(mergePreferenceSnapshots(base, deviceB), deviceA);
  assert.deepEqual(aThenB.favorites.slice().sort(), bThenA.favorites.slice().sort());
  assert.deepEqual(aThenB.cart, bThenA.cart);
  assert.equal(aThenB.cart["urban-noir"], 3);
  assert.deepEqual(aThenB.favorites, ["urban-001", "urban-002"]);
});

test("backup calls only the explicit merge RPC and safely repeats the same payload", async () => {
  const failure = { code: "NETWORK_ERROR" };
  const mock = mockClient({ rpcResponses: [{ error: failure }, { error: null }] });
  const snapshot = { favorites: ["urban-001"], cart: { "urban-noir": 3 } };

  await assert.rejects(backupPreferences(mock.client, snapshot), (error) => error === failure);
  await backupPreferences(mock.client, snapshot);
  assert.deepEqual(mock.calls, [
    ["rpc", "capverse_merge_preferences", {
      favorite_ids: ["urban-001"],
      cart_items: { "urban-noir": 3 },
    }],
    ["rpc", "capverse_merge_preferences", {
      favorite_ids: ["urban-001"],
      cart_items: { "urban-noir": 3 },
    }],
  ]);
});

test("restore reads only the requested owner and filters invalid remote entries", async () => {
  const mock = mockClient({
    selectResponse: {
      data: {
        favorites: ["urban-002", "unknown"],
        cart: { "urban-carbon": 4, "unknown-sku": 8 },
      },
      error: null,
    },
  });

  assert.deepEqual(
    await fetchRemotePreferences(mock.client, "user-2", productIds, skus),
    { favorites: ["urban-002"], cart: { "urban-carbon": 4 } },
  );
  assert.deepEqual(mock.calls, [
    ["from", "capverse_preferences"],
    ["select", "favorites, cart"],
    ["eq", "owner", "user-2"],
    ["maybeSingle"],
  ]);
});

test("prevents applying a restore after sign-out, account switch, or during hydration", () => {
  assert.equal(canApplyPreferences("user-1", true, "user-1"), true);
  assert.equal(canApplyPreferences("user-1", true, "user-2"), false);
  assert.equal(canApplyPreferences("user-1", false, "user-1"), false);
  assert.equal(canApplyPreferences("user-1", true, null), false);
});

test("reports retryable errors without exposing Supabase details", () => {
  assert.match(
    preferencesErrorMessage(new TypeError("private network info"), "backup"),
    /Sin conexión/,
  );
  assert.doesNotMatch(
    preferencesErrorMessage({ message: "private provider info" }, "restore"),
    /private provider info/,
  );
});
