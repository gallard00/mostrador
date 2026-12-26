import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { redirectFor } from "@/lib/auth/access-rules";
import { isSuperadmin, mustChangePassword } from "@/lib/auth/roles";
import { env } from "@/lib/env";
import type { Database } from "@/lib/supabase/database.types";

/** Renueva la sesión si venció y aplica las reglas de access-rules.ts. */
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
  const visitor = data && {
    isSuperadmin: isSuperadmin(data.claims),
    mustChangePassword: mustChangePassword(data.claims),
  };
  const target = redirectFor({ method: request.method, pathname, search }, visitor);
  if (!target) return response;

  const redirect = NextResponse.redirect(new URL(target, request.url));
  // La redirección tiene que llevar las cookies renovadas o se pierde la sesión.
  for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
  redirect.headers.set("Cache-Control", "private, no-store");
  return redirect;
}
