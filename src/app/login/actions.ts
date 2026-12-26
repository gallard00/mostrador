"use server";

import { redirect } from "next/navigation";

import { parseLogin, type LoginFieldErrors } from "@/app/login/schema";
import { isSuperadmin } from "@/lib/auth/roles";
import { safeInternalPath } from "@/lib/auth/safe-path";
import { createClient } from "@/lib/supabase/server";

export type LoginState = { email: string; message?: string; errors?: LoginFieldErrors };

export async function login(_previous: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "");
  const { data: credentials, errors } = parseLogin(formData);
  if (errors) return { email, errors };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword(credentials);

  if (error) {
    if (error.code === "invalid_credentials") {
      return { email, message: "El email o la contraseña no son correctos." };
    }
    if (error.status === 429) {
      return { email, message: "Hiciste muchos intentos. Esperá unos minutos y probá de nuevo." };
    }
    console.error("Falló el login", { code: error.code, status: error.status });
    return { email, message: "No pudimos conectarnos. Probá de nuevo en un momento." };
  }

  redirect(
    safeInternalPath(formData.get("next")) ?? (isSuperadmin(data.user) ? "/admin" : "/"),
  );
}

export async function logout() {
  const supabase = await createClient();
  // "local" cierra solo este dispositivo, no el resto de los celulares del usuario.
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}
