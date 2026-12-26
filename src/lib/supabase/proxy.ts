import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { isSuperadmin } from "@/lib/auth/roles";
import { env } from "@/lib/env";
import type { Database } from "@/lib/supabase/database.types";

/** Renueva la sesión si venció y manda al login a quien no la tiene. */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookiesToSet, headers) {
          for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
          // Evitan que un CDN guarde una respuesta con la sesión de alguien.
          for (const [name, value] of Object.entries(headers)) response.headers.set(name, value);
        },
      },
    },
  );

  // No poner código entre createServerClient y getClaims: puede cerrar sesiones al azar.
  const { data } = await supabase.auth.getClaims();

  const { pathname, search } = request.nextUrl;

  function redirectTo(path: string) {
    const redirect = NextResponse.redirect(new URL(path, request.url));
    // La redirección tiene que llevar las cookies renovadas o se pierde la sesión.
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    redirect.headers.set("Cache-Control", "private, no-store");
    return redirect;
  }

  if (!data) {
    if (pathname === "/login") return response;
    return redirectTo(
      pathname === "/" ? "/login" : `/login?next=${encodeURIComponent(pathname + search)}`,
    );
  }

  // Los POST son Server Actions: se dejan pasar siempre.
  if (request.method !== "GET") return response;

  const superadmin = isSuperadmin(data.claims);
  if (pathname === "/login") return redirectTo(superadmin ? "/admin" : "/");
  if (pathname === "/" && superadmin) return redirectTo("/admin");
  if ((pathname === "/admin" || pathname.startsWith("/admin/")) && !superadmin) {
    return redirectTo("/");
  }
  return response;
}
