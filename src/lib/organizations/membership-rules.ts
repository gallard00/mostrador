import type { Enums } from "@/lib/supabase/database.types";

type Visited = {
  status: Enums<"organization_status">;
  /** null: puede ver que el negocio existe, pero no pertenece a él (el superadmin). */
  role: Enums<"membership_role"> | null;
  enabledModules: readonly string[];
};

export type Access = "not-found" | "not-member" | "suspended" | "granted";

/** Qué le corresponde a quien abre el link de un negocio. */
export function accessTo(organization: Visited | null): Access {
  if (!organization) return "not-found";
  if (!organization.role) return "not-member";
  if (organization.status === "suspendido") return "suspended";
  return "granted";
}

/** La misma regla que `private.has_module()` aplica en la base. */
export function canUseModule(organization: Visited | null, moduleKey: string) {
  return accessTo(organization) === "granted" && !!organization?.enabledModules.includes(moduleKey);
}
