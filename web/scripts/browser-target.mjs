import assert from "node:assert/strict";

const local = url => url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname);
const preview = "https://capverse-platform-git-feat-ultimate-web-experience-daniel-rios.vercel.app";

export function checkBrowserTarget(app, debug) {
  assert.ok(!app.username && !app.password && (local(app) || app.origin === preview), "Choose localhost or the authorized CAPVERSE Preview");
  assert.ok(local(debug) && !debug.username && !debug.password, "DevTools must remain local");
}
