import fs from "node:fs";
for (const file of [".env.production.local", ".env.local", ".env.production", ".env"]) {
  if (fs.existsSync(file)) process.loadEnvFile(file);
}
const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
function fail(message) { console.error(message); process.exit(1); }
if (Boolean(url) !== Boolean(key)) fail("Supabase: URL y clave pública deben configurarse juntas.");
if (!url) { console.log("Supabase sin activar; la web conserva su modo local."); process.exit(0); }
try {
  const parsed = new URL(url);
  if (parsed.protocol !== "https:" && !["localhost", "127.0.0.1"].includes(parsed.hostname)) throw Error();
  if (parsed.username || parsed.password || parsed.search || parsed.hash) throw Error();
} catch { fail("Supabase: URL inválida; no se muestra su valor."); }
let publicKey = key.startsWith("sb_publishable_");
if (!publicKey) {
  try { publicKey = JSON.parse(Buffer.from(key.split(".")[1], "base64url")).role === "anon"; } catch { /* Reject unknown key formats. */ }
}
if (!publicKey) fail("Supabase: usa una clave publishable o anon. Nunca secret o service_role en NEXT_PUBLIC_.");
console.log("Configuración pública Supabase válida. Esto no comprueba la conexión remota.");
