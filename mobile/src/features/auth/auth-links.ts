const emailOtpTypes = new Set([
  "email",
  "email_change",
  "invite",
  "magiclink",
  "recovery",
  "signup",
]);

export type AuthCallback =
  | { kind: "code"; code: string; type: string | null }
  | { kind: "otp"; tokenHash: string; type: string }
  | {
      kind: "session";
      accessToken: string;
      refreshToken: string;
      type: string | null;
    }
  | { kind: "error"; code: string }
  | { kind: "invalid" };

export function parseAuthCallback(
  urlValue: string,
  platform: string,
  webOrigin?: string,
): AuthCallback | null {
  let url: URL;
  try {
    url = new URL(urlValue);
  } catch {
    return null;
  }

  const isMobileCallback =
    url.protocol === "capverse:" && (url.hostname === "cuenta" || url.pathname === "/cuenta");
  const isWebCallback =
    platform === "web" &&
    webOrigin !== undefined &&
    url.origin === webOrigin &&
    (url.protocol === "https:" || url.protocol === "http:") &&
    /^\/cuenta\/?$/.test(url.pathname);
  if (!isMobileCallback && !isWebCallback) return null;

  const query = new URLSearchParams(url.search);
  const fragment = new URLSearchParams(url.hash.replace(/^#/, ""));
  const read = (key: string) => query.get(key) ?? fragment.get(key);
  const type = read("type");
  const errorCode = read("error_code") ?? read("error");
  if (errorCode) return { kind: "error", code: errorCode };

  const code = read("code");
  if (code) return { kind: "code", code, type };

  const tokenHash = read("token_hash");
  if (tokenHash && type && emailOtpTypes.has(type)) {
    return { kind: "otp", tokenHash, type };
  }

  const accessToken = read("access_token");
  const refreshToken = read("refresh_token");
  if (accessToken && refreshToken) {
    return { kind: "session", accessToken, refreshToken, type };
  }

  if (
    type === "recovery" ||
    tokenHash !== null ||
    accessToken !== null ||
    refreshToken !== null ||
    code !== null
  ) {
    return { kind: "invalid" };
  }

  return null;
}
