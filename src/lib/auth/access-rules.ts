type Visit = { method: string; pathname: string; search: string };
type Visitor = { isSuperadmin: boolean } | null;

/** La pantalla que le toca a cada uno al entrar. */
export function homePath(isSuperadmin: boolean) {
  return isSuperadmin ? "/admin" : "/";
}

/**
 * A dónde mandar una visita, o null si puede seguir. Las reglas van en orden y
 * corta la primera que se cumple, como los filtros de Spring Security.
 * Es solo comodidad para el usuario: el permiso lo controla cada página y la base.
 */
export function redirectFor(
  { method, pathname, search }: Visit,
  visitor: Visitor,
): string | null {
  if (!visitor) {
    if (pathname === "/login") return null;
    if (pathname === "/") return "/login";
    return `/login?next=${encodeURIComponent(pathname + search)}`;
  }

  // Los POST son Server Actions: se dejan pasar siempre.
  if (method !== "GET") return null;

  const home = homePath(visitor.isSuperadmin);
  if (pathname === "/login") return home;
  if (pathname === "/" && home !== "/") return home;
  if (isAdminPath(pathname) && !visitor.isSuperadmin) return home;
  return null;
}

function isAdminPath(pathname: string) {
  return pathname === "/admin" || pathname.startsWith("/admin/");
}
