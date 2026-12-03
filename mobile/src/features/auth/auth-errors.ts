import type { AuthError } from "@supabase/supabase-js";

/**
 * Never surface provider messages: they can include internal details or hints.
 * Classify by code/status and keep the copy safe for the storefront.
 */
export function authErrorMessage(error: AuthError): string {
  const code = error.code ?? "";
  const status = error.status ?? 0;

  if (code === "invalid_credentials") return "Correo o contraseña incorrectos.";
  if (code === "email_not_confirmed") return "Confirma tu correo antes de entrar.";
  if (code === "user_already_exists" || code === "email_exists") {
    return "Ya existe una cuenta con este correo.";
  }
  if (code === "weak_password") return "Usa una contraseña de al menos 8 caracteres.";
  if (code === "over_email_send_rate_limit" || status === 429) {
    return "Espera un momento antes de solicitar otro correo.";
  }
  if (code === "session_expired" || code === "refresh_token_not_found") {
    return "Tu sesión venció. Vuelve a iniciar sesión.";
  }
  if (code === "validation_failed") return "Revisa el formato del correo y la contraseña.";
  if (status >= 500) return "El servicio de cuentas no está disponible. Inténtalo más tarde.";
  return "No pudimos completar la operación. Revisa tu conexión e inténtalo de nuevo.";
}
