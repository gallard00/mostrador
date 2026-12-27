import "server-only";

import { notFound } from "next/navigation";
import { cache } from "react";

import { requireUser } from "@/lib/auth/session";
import { accessTo, canUseModule } from "@/lib/organizations/membership-rules";
import { createClient } from "@/lib/supabase/server";

/**
 * El negocio de un link con el rol de quien lo abre, o null. Un negocio ajeno también
 * da null: la seguridad por fila no lo devuelve, así que no se puede averiguar si existe.
 * cache() evita repetir la consulta cuando la piden el layout, el módulo y la página.
 */
export const getOrganizationBySlug = cache(async (slug: string) => {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("organizations")
    .select("id, name, slug, status, organization_modules(module_key, enabled), memberships(role)")
    .eq("slug", slug)
    // Filtra las membresías, no el negocio: el dueño también ve las de sus empleados.
    .eq("memberships.user_id", user.id)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;

  const { organization_modules, memberships, ...organization } = data;
  return {
    ...organization,
    role: memberships[0]?.role ?? null,
    enabledModules: organization_modules.filter((m) => m.enabled).map((m) => m.module_key),
  };
});

/** Negocios a los que pertenece quien ingresó. */
export async function listMyOrganizations() {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("organizations")
    .select("id, name, slug, memberships!inner()")
    .eq("memberships.user_id", user.id)
    .order("name");
  if (error) throw error;
  return data;
}

/** Llamarla en las páginas y Server Actions del negocio que no son de un módulo. */
export async function requireOrganization(slug: string) {
  const organization = await getOrganizationBySlug(slug);
  if (!organization || accessTo(organization) !== "granted") notFound();
  return organization;
}

/** Llamarla en las páginas y Server Actions que son solo del dueño. */
export async function requireOwner(slug: string) {
  const organization = await requireOrganization(slug);
  if (organization.role !== "admin") notFound();
  return organization;
}

/** Llamarla en el layout, en cada página y en cada Server Action de un módulo. */
export async function requireModule(slug: string, moduleKey: string) {
  const organization = await getOrganizationBySlug(slug);
  if (!organization || !canUseModule(organization, moduleKey)) notFound();
  return organization;
}
