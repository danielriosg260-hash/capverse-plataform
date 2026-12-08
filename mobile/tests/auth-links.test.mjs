import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import ts from "typescript";

const source = await readFile(
  new URL("../src/features/auth/auth-links.ts", import.meta.url),
  "utf8",
);
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 },
});
const sourceUrl = `data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`;
const { parseAuthCallback } = await import(sourceUrl);

test("parses native PKCE confirmation and recovery callbacks", () => {
  assert.deepEqual(
    parseAuthCallback("capverse://cuenta?code=one-time-code&type=recovery", "android"),
    { kind: "code", code: "one-time-code", type: "recovery" },
  );
});

test("parses token-hash verification and legacy session fragments", () => {
  assert.deepEqual(
    parseAuthCallback("capverse://cuenta?token_hash=one-time-hash&type=signup", "ios"),
    { kind: "otp", tokenHash: "one-time-hash", type: "signup" },
  );
  assert.deepEqual(
    parseAuthCallback("capverse://cuenta#access_token=access&refresh_token=refresh", "android"),
    {
      kind: "session",
      accessToken: "access",
      refreshToken: "refresh",
      type: null,
    },
  );
});

test("classifies expired and incomplete callbacks without exposing descriptions", () => {
  assert.deepEqual(
    parseAuthCallback(
      "capverse://cuenta?error_code=otp_expired&error_description=private-text",
      "android",
    ),
    { kind: "error", code: "otp_expired" },
  );
  assert.deepEqual(
    parseAuthCallback("capverse://cuenta?type=recovery", "android"),
    { kind: "invalid" },
  );
});

test("accepts only the callback route on the configured scheme or web origin", () => {
  assert.equal(parseAuthCallback("capverse://other?code=secret", "android"), null);
  assert.equal(parseAuthCallback("https://example.test/otra?code=secret", "web"), null);
  assert.equal(
    parseAuthCallback("https://other.test/cuenta?code=secret", "web", "https://example.test"),
    null,
  );
  assert.deepEqual(
    parseAuthCallback("https://example.test/cuenta?code=code", "web", "https://example.test"),
    { kind: "code", code: "code", type: null },
  );
});
