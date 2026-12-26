export const SUPERADMIN_ROLE = "superadmin";

/**
 * El rol se lee solo de app_metadata, que únicamente se escribe desde el servidor.
 * user_metadata lo puede editar el propio usuario, así que nunca sirve para permisos.
 */
export function isSuperadmin(
  claims: { app_metadata?: Record<string, unknown> } | null | undefined,
) {
  return claims?.app_metadata?.role === SUPERADMIN_ROLE;
}
