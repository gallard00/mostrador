import "server-only";

import { fetchAllRows } from "@/lib/supabase/pages";
import { createClient } from "@/lib/supabase/server";

/** Los productos de la lista, por nombre. Está en lib porque la usan Productos y Caja. */
export async function listProducts(organizationId: string) {
  const supabase = await createClient();
  return fetchAllRows((from, to) =>
    supabase
      .from("products")
      .select("id, name, unit, price")
      .eq("organization_id", organizationId)
      .is("archived_at", null)
      .order("name")
      .order("id")
      .range(from, to),
  );
}

export type ProductListItem = Awaited<ReturnType<typeof listProducts>>[number];
