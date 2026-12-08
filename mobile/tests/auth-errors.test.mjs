import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import ts from "typescript";

const source = await readFile(
  new URL("../src/features/auth/auth-errors.ts", import.meta.url),
  "utf8",
);
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 },
});
const sourceUrl = `data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`;
const { authErrorMessage } = await import(sourceUrl);

test("maps credential and confirmation errors to safe Spanish copy", () => {
  assert.equal(
    authErrorMessage({ code: "invalid_credentials", message: "provider detail" }),
    "Correo o contraseña incorrectos.",
  );
  assert.equal(
    authErrorMessage({ code: "email_not_confirmed", message: "provider detail" }),
    "Confirma tu correo antes de entrar.",
  );
});

test("maps expired links, sessions, and rate limits without provider messages", () => {
  assert.equal(
    authErrorMessage({ code: "otp_expired", message: "private token detail" }),
    "El enlace venció o ya no es válido. Solicita uno nuevo.",
  );
  assert.equal(
    authErrorMessage({ name: "AuthPKCECodeVerifierMissingError" }),
    "El enlace venció o ya no es válido. Solicita uno nuevo.",
  );
  assert.equal(
    authErrorMessage({ code: "session_expired" }),
    "Tu sesión venció. Vuelve a iniciar sesión.",
  );
  assert.equal(authErrorMessage({ status: 429 }), "Espera un momento antes de solicitar otro correo.");
});

test("maps disconnection and service outages without provider details", () => {
  assert.equal(
    authErrorMessage(new TypeError("private network diagnostic")),
    "No hay conexión con el servicio de cuentas. Revisa tu conexión e inténtalo de nuevo.",
  );
  assert.equal(
    authErrorMessage({ status: 503, message: "private provider detail" }),
    "El servicio de cuentas no está disponible. Inténtalo más tarde.",
  );
});
