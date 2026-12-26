type Visit = { method: string; pathname: string; search: string };
type Visitor = { isSuperadmin: boolean; mustChangePassword: boolean } | null;

const CHANGE_PASSWORD_PATH = "/login/contrasena";

/** La pantalla que le toca a cada uno al entrar. */
export function homePath(isSuperadmin: boolean) {
  return isSuperadmin ? "/admin" : "/";
}

/** La pantalla para reemplazar la contraseña temporal, que después sigue a `next`. */
export function changePasswordPath(next = "/") {
  return next === "/"
    ? CHANGE_PASSWORD_PATH
    : `${CHANGE_PASSWORD_PATH}?next=${encodeURIComponent(next)}`;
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
  if (isPublicPath(pathname)) return null;

  if (!visitor) {
    if (pathname === "/login") return null;
    if (pathname === "/") return "/login";
    return `/login?next=${encodeURIComponent(pathname + search)}`;
  }

  // Los POST son Server Actions: se dejan pasar siempre.
  if (method !== "GET") return null;

  const home = homePath(visitor.isSuperadmin);
  if (visitor.mustChangePassword) {
    if (pathname === CHANGE_PASSWORD_PATH) return null;
    return changePasswordPath(pathname === "/login" ? home : pathname + search);
  }
  if (pathname === "/login" || pathname === CHANGE_PASSWORD_PATH) return home;
  if (pathname === "/" && home !== "/") return home;
  if (isAdminPath(pathname) && !visitor.isSuperadmin) return home;
  return null;
}

function isAdminPath(pathname: string) {
  return pathname === "/admin" || pathname.startsWith("/admin/");
}

/** Las reservas online de un negocio: /la-vid/reservar. Las usan sus clientes, sin cuenta. */
function isPublicPath(pathname: string) {
  return /^\/[^/]+\/reservar$/.test(pathname);
}
