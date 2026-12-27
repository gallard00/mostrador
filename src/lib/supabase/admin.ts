import "server-only";

import { createClient } from "@supabase/supabase-js";

import { env } from "@/lib/env";
import type { Database } from "@/lib/supabase/database.types";

/**
 * Cliente con la clave secreta: saltea la seguridad por fila. Tiene dos usos:
 * - Administrar cuentas (`auth.admin`), siempre después de controlar el permiso:
 *   `requireSuperadmin()`, `requireOwner()` sobre los empleados de su negocio, o
 *   `getCurrentUser()` sobre la propia cuenta.
 * - Las reservas online, donde no hay sesión. Solo llama a las funciones de Postgres de
 *   esa página, que controlan que el negocio tome reservas.
 * Para leer y escribir tablas está el cliente de `server.ts`, que respeta los permisos de
 * quien ingresó.
 */
export function createAdminClient() {
  // Se lee acá y no en env.ts porque ese archivo también termina en el navegador.
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!secretKey) throw new Error("Falta la variable SUPABASE_SECRET_KEY. Mirá .env.example.");

  return createClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
