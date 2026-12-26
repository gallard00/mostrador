import "server-only";

import { fetchAllRows } from "@/lib/supabase/pages";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/uuid";

/** Tope de movimientos que muestra la cuenta de un cliente. */
export const LIST_LIMIT = 100;

const MOVEMENT_COLUMNS =
  "id, reason, amount, description, method, created_at, voided_at, session_id, sale_id, cash_sessions(closed_at), sales(description, sale_items(name, unit, quantity))";

/** Los clientes con algo anotado, primero los que más deben. */
export async function listBalances(organizationId: string) {
  const supabase = await createClient();
  return fetchAllRows((from, to) =>
    supabase
      .rpc("customer_balances", { p_organization_id: organizationId })
      .order("balance", { ascending: false })
      .order("customer_id")
      .range(from, to),
  );
}

/** Cuánto le deben al negocio entre todos. */
export async function getCreditTotal(organizationId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("credit_total", {
    p_organization_id: organizationId,
  });
  if (error) throw error;
  return data;
}

/**
 * Un cliente y lo que debe, o null si no existe. También sirve para uno que se sacó de la
 * lista: puede seguir debiendo.
 */
export async function getAccount(organizationId: string, customerId: string) {
  if (!isUuid(customerId)) return null;

  const supabase = await createClient();
  const [customer, balance] = await Promise.all([
    supabase
      .from("customers")
      .select("id, name, archived_at")
      .eq("organization_id", organizationId)
      .eq("id", customerId)
      .maybeSingle(),
    supabase.rpc("customer_balance", { p_customer_id: customerId }),
  ]);
  if (customer.error) throw customer.error;
  if (balance.error) throw balance.error;
  return customer.data && { ...customer.data, balance: balance.data };
}

/** Los últimos movimientos de un cliente, del más nuevo al más viejo. */
export async function listMovements(customerId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("credit_movements")
    .select(MOVEMENT_COLUMNS)
    .eq("customer_id", customerId)
    .order("created_at", { ascending: false })
    .limit(LIST_LIMIT);
  if (error) throw error;
  return data;
}

export type Movement = Awaited<ReturnType<typeof listMovements>>[number];

export async function getMovement(customerId: string, id: string) {
  if (!isUuid(id)) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("credit_movements")
    .select(MOVEMENT_COLUMNS)
    .eq("customer_id", customerId)
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data;
}
