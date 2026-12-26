import "server-only";

import type { StockProduct } from "@/app/[slug]/(privado)/stock/level";
import { fetchAllRows } from "@/lib/supabase/pages";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/uuid";

const RECENT_MOVEMENTS = 20;
const PRODUCT_COLUMNS = "id, name, unit, level:stock_levels(quantity, min_quantity)";

/** Los productos de la lista con lo que hay de cada uno, por nombre. */
export async function listStock(organizationId: string): Promise<StockProduct[]> {
  const supabase = await createClient();
  return fetchAllRows((from, to) =>
    supabase
      .from("products")
      .select(PRODUCT_COLUMNS)
      .eq("organization_id", organizationId)
      .is("archived_at", null)
      .order("name")
      .order("id")
      .range(from, to),
  );
}

export async function getStock(organizationId: string, id: string): Promise<StockProduct | null> {
  if (!isUuid(id)) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .select(PRODUCT_COLUMNS)
    .eq("organization_id", organizationId)
    .eq("id", id)
    .is("archived_at", null)
    .maybeSingle();
  if (error) throw error;
  return data;
}

/** Los últimos cambios de un producto, del más nuevo al más viejo. */
export async function listMovements(productId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("stock_movements")
    .select("id, reason, quantity, created_at")
    .eq("product_id", productId)
    .order("created_at", { ascending: false })
    .limit(RECENT_MOVEMENTS);
  if (error) throw error;
  return data;
}
