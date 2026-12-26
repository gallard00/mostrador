import "server-only";

import { createClient } from "@/lib/supabase/server";

/** Lo máximo que devuelve Supabase por consulta (max_rows). */
const PAGE_SIZE = 1000;

/**
 * Los clientes de la lista, por nombre. Está en lib porque la usan Clientes y Caja.
 * Pide de a páginas: si no, a partir del cliente 1001 faltarían sin ningún aviso.
 */
export async function listCustomers(organizationId: string) {
  const supabase = await createClient();
  const fetchPage = async (from: number) => {
    const { data, error } = await supabase
      .from("customers")
      .select("id, name, phone")
      .eq("organization_id", organizationId)
      .is("archived_at", null)
      .order("name")
      .order("id")
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw error;
    return data;
  };

  const customers = await fetchPage(0);
  while (customers.length > 0 && customers.length % PAGE_SIZE === 0) {
    const page = await fetchPage(customers.length);
    if (page.length === 0) break;
    customers.push(...page);
  }
  return customers;
}

export type CustomerListItem = Awaited<ReturnType<typeof listCustomers>>[number];
