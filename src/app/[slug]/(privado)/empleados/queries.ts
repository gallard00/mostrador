import "server-only";

import { getAccounts } from "@/lib/auth/accounts";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/uuid";

/**
 * Los empleados del negocio, primero los que tienen acceso. Quiénes son lo decide la
 * seguridad por fila; el nombre y el email están en Auth y se piden aparte.
 */
export async function listEmployees(organizationId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("memberships")
    .select("user_id, active")
    .eq("organization_id", organizationId)
    .eq("role", "empleado");
  if (error) throw error;

  const activeById = new Map(data.map(({ user_id, active }) => [user_id, active]));
  const accounts = await getAccounts([...activeById.keys()]);
  return accounts
    .map((account) => ({ ...account, active: activeById.get(account.id) === true }))
    .sort((a, b) => Number(b.active) - Number(a.active) || a.name.localeCompare(b.name, "es"));
}

/** Un empleado de este negocio, o null si no lo es. */
export async function getEmployee(organizationId: string, id: string) {
  if (!isUuid(id)) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("memberships")
    .select("active")
    .eq("organization_id", organizationId)
    .eq("user_id", id)
    .eq("role", "empleado")
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;

  const [account] = await getAccounts([id]);
  return { ...account, active: data.active };
}
