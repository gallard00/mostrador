import "server-only";

import { createServerClient } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies } from "next/headers";

import { env } from "@/lib/env";
import type { Database } from "@/lib/supabase/database.types";

/** Cliente de Supabase con la sesión del usuario. Se crea uno por request. */
export async function createClient() {
  const cookieStore = await cookies();
  // El cliente mira la hora para saber si la sesión venció. io() le avisa a Next
  // que eso depende del request y no se puede adelantar al precargar la página.
  await io();

  return createServerClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll(cookiesToSet) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options);
            }
          } catch {
            // Un Server Component no puede escribir cookies. No es un problema:
            // proxy.ts ya renovó la sesión antes de llegar acá.
          }
        },
      },
    },
  );
}
