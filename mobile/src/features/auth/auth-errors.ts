/**
 * Never surface provider messages: they can include internal details or hints.
 * Classify by code/status and keep the copy safe for the storefront.
 */
export function authErrorMessage(error: unknown): string {
  const details =
    error && typeof error === "object" ? (error as Record<string, unknown>) : {};
  const code = typeof details.code === "string" ? details.code : "";
  const status = typeof details.status === "number" ? details.status : 0;
  const name = typeof details.name === "string" ? details.name : "";

  if (code === "invalid_credentials") return "Correo o contraseña incorrectos.";
  if (code === "email_not_confirmed") return "Confirma tu correo antes de entrar.";
  if (code === "user_already_exists" || code === "email_exists") {
    return "Ya existe una cuenta con este correo.";
  }
  if (code === "weak_password") return "Usa una contraseña de al menos 8 caracteres.";
  if (
    code === "otp_expired" ||
    code === "flow_state_expired" ||
    code === "flow_state_not_found" ||
    code === "pkce_code_verifier_not_found" ||
    code === "bad_code_verifier" ||
    code === "pkce_verification_failed" ||
    name === "AuthPKCECodeVerifierMissingError" ||
    name === "AuthPKCEGrantCodeExchangeError"
  ) {
    return "El enlace venció o ya no es válido. Solicita uno nuevo.";
  }
  if (code === "over_email_send_rate_limit" || status === 429) {
    return "Espera un momento antes de solicitar otro correo.";
  }
  if (
    code === "session_expired" ||
    code === "refresh_token_not_found" ||
    code === "refresh_token_already_used" ||
    code === "session_not_found"
  ) {
    return "Tu sesión venció. Vuelve a iniciar sesión.";
  }
  if (code === "validation_failed") return "Revisa el formato del correo y la contraseña.";
  if (status >= 500) return "El servicio de cuentas no está disponible. Inténtalo más tarde.";
  if (name === "AuthRetryableFetchError" || name === "TypeError") {
    return "No hay conexión con el servicio de cuentas. Revisa tu conexión e inténtalo de nuevo.";
  }
  return "No pudimos completar la operación. Revisa tu conexión e inténtalo de nuevo.";
}
