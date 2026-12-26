import "server-only";

import type { User } from "@supabase/supabase-js";

import { MUST_CHANGE_PASSWORD } from "@/lib/auth/roles";
import { generateTemporaryPassword } from "@/lib/auth/temporary-password";
import { createAdminClient } from "@/lib/supabase/admin";

export type Account = { id: string; name: string; email: string };

type NewAccountResult =
  | { ok: true; userId: string; temporaryPassword: string }
  | { ok: false; reason: "email_taken" | "unexpected" };

/** Crea la cuenta con una contraseña temporal que hay que cambiar en el primer ingreso. */
export async function createAccount(account: {
  name: string;
  email: string;
}): Promise<NewAccountResult> {
  const temporaryPassword = generateTemporaryPassword();
  const { data, error } = await createAdminClient().auth.admin.createUser({
    email: account.email,
    password: temporaryPassword,
    email_confirm: true,
    user_metadata: { name: account.name },
    app_metadata: { [MUST_CHANGE_PASSWORD]: true },
  });

  if (error) {
    if (error.code === "email_exists") return { ok: false, reason: "email_taken" };
    console.error("No se pudo crear la cuenta", { code: error.code, status: error.status });
    return { ok: false, reason: "unexpected" };
  }
  return { ok: true, userId: data.user.id, temporaryPassword };
}

export async function deleteAccount(userId: string) {
  const { error } = await createAdminClient().auth.admin.deleteUser(userId);
  if (error) console.error("Quedó una cuenta sin negocio", { userId, code: error.code });
}

/** Reemplaza la contraseña por una temporal y cierra las sesiones abiertas. */
export async function resetPassword(userId: string): Promise<string | null> {
  const temporaryPassword = generateTemporaryPassword();
  const { error } = await createAdminClient().auth.admin.updateUserById(userId, {
    password: temporaryPassword,
    app_metadata: { [MUST_CHANGE_PASSWORD]: true },
  });
  if (error) {
    console.error("No se pudo generar otra contraseña", { code: error.code, status: error.status });
    return null;
  }
  return temporaryPassword;
}

/** Saca la marca de contraseña temporal. Solo la clave secreta puede tocar app_metadata. */
export async function markPasswordAsChanged(userId: string) {
  const { error } = await createAdminClient().auth.admin.updateUserById(userId, {
    app_metadata: { [MUST_CHANGE_PASSWORD]: false },
  });
  if (error) throw error;
}

export async function getAccounts(userIds: readonly string[]): Promise<Account[]> {
  const { admin } = createAdminClient().auth;
  return Promise.all(
    userIds.map(async (id) => {
      const { data, error } = await admin.getUserById(id);
      if (error) throw error;
      return toAccount(data.user);
    }),
  );
}

function toAccount(user: User): Account {
  return { id: user.id, name: String(user.user_metadata.name ?? ""), email: user.email ?? "" };
}
