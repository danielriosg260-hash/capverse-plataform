import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import ts from "typescript";

const source = await readFile(
  new URL("../src/features/profile/profile-service.ts", import.meta.url),
  "utf8",
);
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 },
});
const sourceUrl = `data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`;
const {
  fetchProfileDisplayName,
  normalizeProfileDisplayName,
  profileErrorMessage,
  saveProfileDisplayName,
} = await import(sourceUrl);

function mockClient(response) {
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
      return response;
    },
    async upsert(row) {
      calls.push(["upsert", row]);
      return response;
    },
  };
  return {
    calls,
    client: {
      from(table) {
        calls.push(["from", table]);
        return query;
      },
    },
  };
}

test("loads only the authenticated owner's display name", async () => {
  const mock = mockClient({ data: { display_name: "Daniel" }, error: null });

  assert.equal(await fetchProfileDisplayName(mock.client, "user-123"), "Daniel");
  assert.deepEqual(mock.calls, [
    ["from", "capverse_profiles"],
    ["select", "display_name"],
    ["eq", "owner", "user-123"],
    ["maybeSingle"],
  ]);
});

test("returns an empty editable value when the profile row does not exist", async () => {
  const mock = mockClient({ data: null, error: null });

  assert.equal(await fetchProfileDisplayName(mock.client, "user-123"), "");
});

test("trims and upserts only the existing profile contract fields", async () => {
  const mock = mockClient({ data: null, error: null });

  assert.equal(await saveProfileDisplayName(mock.client, "user-123", "  Dana Ríos  "), "Dana Ríos");
  assert.deepEqual(mock.calls, [
    ["from", "capverse_profiles"],
    ["upsert", { owner: "user-123", display_name: "Dana Ríos" }],
  ]);
});

test("rejects empty or oversized names without writing and hides provider details", async () => {
  const mock = mockClient({ data: null, error: null });

  assert.equal(normalizeProfileDisplayName("   "), null);
  assert.equal(normalizeProfileDisplayName("x".repeat(81)), null);
  await assert.rejects(saveProfileDisplayName(mock.client, "user-123", "   "));
  assert.deepEqual(mock.calls, []);
  assert.equal(
    profileErrorMessage(new TypeError("private network data"), "load"),
    "No hay conexión con el servicio de perfiles. Revisa tu conexión e inténtalo de nuevo.",
  );
  assert.equal(
    profileErrorMessage({ message: "private provider data" }, "save"),
    "No pudimos guardar tu perfil. Inténtalo de nuevo.",
  );
});
