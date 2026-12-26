import "server-only";

import type { Module } from "@/lib/organizations/modules";
import { createClient } from "@/lib/supabase/server";

export async function listModules(): Promise<Module[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("modules").select("*").order("name");
  if (error) throw error;
  return data;
}

export async function listOrganizations() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("organizations")
    .select("id, name, slug, business_type, status")
    .order("name");
  if (error) throw error;
  return data;
}

/** Un negocio con sus módulos prendidos y las cuentas que lo administran, o null si no existe. */
export async function getOrganization(id: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("organizations")
    .select(
      "id, name, slug, business_type, status, organization_modules(module_key, enabled), memberships(user_id, role)",
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;

  const { organization_modules, memberships, ...organization } = data;
  return {
    ...organization,
    enabledModules: organization_modules.filter((m) => m.enabled).map((m) => m.module_key),
    adminIds: memberships.filter((m) => m.role === "admin").map((m) => m.user_id),
  };
}
