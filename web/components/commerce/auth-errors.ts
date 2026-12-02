export type AuthFailure = { message: string; emailCooldown: boolean };

// Only stable codes/status are interpreted. Never display raw provider responses or URLs.
export function authFailure(error: unknown): AuthFailure {
  const value = error && typeof error === "object" ? error as { code?: string; status?: number; name?: string } : {};
  const emailCooldown = value.code === "over_email_send_rate_limit";
  const messages: Record<string, string> = {
    over_email_send_rate_limit: "El servicio de correo alcanzó su límite temporal. Espera antes de solicitar otro correo. Si ya tienes cuenta, puedes iniciar sesión.",
    over_request_rate_limit: "Demasiados intentos. Espera unos minutos antes de volver a intentarlo.",
    invalid_credentials: "El correo o la contraseña no son correctos.",
    email_not_confirmed: "Confirma tu correo antes de iniciar sesión. Revisa también la carpeta de spam.",
    email_address_not_authorized: "El envío de correos a esta dirección no está disponible todavía. Inténtalo más tarde.",
    email_address_invalid: "Introduce una dirección de correo válida.",
    user_already_exists: "No se pudo completar el registro. Si ya tienes cuenta, inicia sesión o recupera tu contraseña.",
    signup_disabled: "El registro no está disponible por el momento.",
    weak_password: "La contraseña no cumple los requisitos de seguridad. Usa una más larga y combina letras, números y símbolos.",
    same_password: "Elige una contraseña diferente de la actual.",
    otp_expired: "Este enlace caducó o ya se utilizó. Solicita un enlace nuevo.",
    flow_state_expired: "Este enlace caducó. Solicita un enlace nuevo.",
    flow_state_not_found: "No se pudo validar el enlace. Solicita otro y ábrelo en el mismo navegador.",
    bad_code_verifier: "No se pudo validar el enlace. Solicita otro y ábrelo en el mismo navegador.",
    session_expired: "Tu sesión caducó. Inicia sesión de nuevo.",
    session_not_found: "Tu sesión ya no está disponible. Inicia sesión de nuevo.",
    reauthentication_needed: "Para cambiar la contraseña, inicia sesión de nuevo y vuelve a intentarlo.",
    user_banned: "Esta cuenta no tiene acceso en este momento.",
    request_timeout: "La conexión tardó demasiado. Comprueba tu conexión y vuelve a intentarlo.",
  };
  const fallback = value.status === 429 ? messages.over_request_rate_limit
    : value.status === 0 || value.name === "AuthRetryableFetchError" || value.name === "TypeError"
      ? "No se pudo conectar con el servicio. Comprueba tu conexión y vuelve a intentarlo."
      : "No se pudo completar la operación. Inténtalo más tarde.";
  return { message: messages[value.code ?? ""] ?? fallback, emailCooldown };
}
