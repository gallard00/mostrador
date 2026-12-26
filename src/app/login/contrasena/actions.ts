"use server";

import { redirect } from "next/navigation";

import { parseNewPassword } from "@/app/login/contrasena/schema";
import { homePath } from "@/lib/auth/access-rules";
import { markPasswordAsChanged } from "@/lib/auth/accounts";
import { safeInternalPath } from "@/lib/auth/safe-path";
import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export type ChangePasswordState = { error?: string; message?: string };

const ERROR_BY_CODE: Record<string, string> = {
  same_password: "Esa es la contraseña que ya tenías. Elegí una distinta.",
  weak_password: "Esa contraseña es muy fácil de adivinar. Probá con otra.",
};

export async function changePassword(
  _previous: ChangePasswordState,
  formData: FormData,
): Promise<ChangePasswordState> {
  // No usa requireUser(): justamente manda a esta pantalla a quien tiene que cambiarla.
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const target = safeInternalPath(formData.get("next")) ?? homePath(user.isSuperadmin);
  if (!user.mustChangePassword) redirect(target);

  const { password, error: invalid } = parseNewPassword(formData);
  if (invalid !== null) return { error: invalid };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    const known = ERROR_BY_CODE[error.code ?? ""];
    if (known) return { error: known };
    console.error("No se pudo cambiar la contraseña", { code: error.code, status: error.status });
    return { message: "No pudimos guardar la contraseña. Probá de nuevo en un momento." };
  }

  await markPasswordAsChanged(user.id);
  // La marca viaja en el token: hay que renovarlo para que deje de pedir el cambio.
  const { error: refreshError } = await supabase.auth.refreshSession();
  if (refreshError) {
    await supabase.auth.signOut({ scope: "local" });
    redirect("/login");
  }
  redirect(target);
}
