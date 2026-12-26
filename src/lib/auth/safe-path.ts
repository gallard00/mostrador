/**
 * Valida a dónde volver después del login. Solo acepta rutas internas, para que
 * un link armado (/login?next=https://otro-sitio) no saque al usuario de la app.
 */
export function safeInternalPath(value: unknown): string | null {
  if (typeof value !== "string" || !value.startsWith("/")) return null;

  const base = "http://interno.invalid";
  let url: URL;
  try {
    url = new URL(value, base);
  } catch {
    return null;
  }
  if (url.origin !== base || url.pathname.startsWith("//")) return null;
  if (url.pathname === "/" || url.pathname === "/login") return null;

  return url.pathname + url.search;
}
