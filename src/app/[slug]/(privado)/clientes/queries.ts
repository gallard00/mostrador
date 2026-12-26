import "server-only";

import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/uuid";

/** Un cliente de la lista, o null si no existe, es de otro negocio o ya no está. */
export async function getCustomer(organizationId: string, id: string) {
  if (!isUuid(id)) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("customers")
    .select("id, name, phone, notes")
    .eq("organization_id", organizationId)
    .eq("id", id)
    .is("archived_at", null)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export type Customer = NonNullable<Awaited<ReturnType<typeof getCustomer>>>;
