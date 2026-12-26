export const SUPERADMIN_ROLE = "superadmin";

type Claims = { app_metadata?: Record<string, unknown> } | null | undefined;

/**
 * El rol se lee solo de app_metadata, que únicamente se escribe desde el servidor.
 * user_metadata lo puede editar el propio usuario, así que nunca sirve para permisos.
 */
export function isSuperadmin(claims: Claims) {
  return claims?.app_metadata?.role === SUPERADMIN_ROLE;
}

/** Marca en app_metadata de quien todavía usa la contraseña temporal que recibió. */
export const MUST_CHANGE_PASSWORD = "must_change_password";

export function mustChangePassword(claims: Claims) {
  return claims?.app_metadata?.[MUST_CHANGE_PASSWORD] === true;
}
