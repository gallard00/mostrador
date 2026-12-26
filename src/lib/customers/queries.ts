import "server-only";

import { fetchAllRows } from "@/lib/supabase/pages";
import { createClient } from "@/lib/supabase/server";

/** Los clientes de la lista, por nombre. Está en lib porque la usan Clientes y Caja. */
export async function listCustomers(organizationId: string) {
  const supabase = await createClient();
  return fetchAllRows((from, to) =>
    supabase
      .from("customers")
      .select("id, name, phone")
      .eq("organization_id", organizationId)
      .is("archived_at", null)
      .order("name")
      .order("id")
      .range(from, to),
  );
}

export type CustomerListItem = Awaited<ReturnType<typeof listCustomers>>[number];
