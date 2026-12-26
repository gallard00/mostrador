import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";

import { changePasswordPath } from "@/lib/auth/access-rules";
import { isSuperadmin, mustChangePassword } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";

export type CurrentUser = {
  id: string;
  email: string;
  isSuperadmin: boolean;
  mustChangePassword: boolean;
};

/**
 * Usuario de la sesión, o null. getClaims() verifica la firma del token;
 * getSession() no lo hace, por eso no se usa en el servidor.
 * cache() evita repetir la verificación dentro de un mismo request.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data) return null;

  const { claims } = data;
  return {
    id: claims.sub,
    email: claims.email ?? "",
    isSuperadmin: isSuperadmin(claims),
    mustChangePassword: mustChangePassword(claims),
  };
});

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.mustChangePassword) redirect(changePasswordPath());
  return user;
}

/** Llamarla en cada página y Server Action de /admin, no solo en el layout. */
export async function requireSuperadmin() {
  const user = await requireUser();
  if (!user.isSuperadmin) redirect("/");
  return user;
}
