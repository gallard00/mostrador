"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { manifest } from "@/app/[slug]/(privado)/clientes/manifest";
import { parseCustomer, type CustomerErrors } from "@/app/[slug]/(privado)/clientes/schema";
import { requireModule } from "@/lib/organizations/membership";
import { createClient } from "@/lib/supabase/server";

export type CustomerState = { errors?: CustomerErrors; message?: string };

const TRY_AGAIN = "No pudimos guardar el cambio. Probá de nuevo en un momento.";

export async function createCustomer(
  slug: string,
  _previous: CustomerState,
  formData: FormData,
): Promise<CustomerState> {
  const organization = await requireModule(slug, manifest.key);
  const { data, errors } = parseCustomer(formData);
  if (errors) return { errors };

  const supabase = await createClient();
  const { error } = await supabase
    .from("customers")
    .insert({ ...data, organization_id: organization.id });
  if (error) {
    console.error("No se pudo crear el cliente", { code: error.code });
    return { message: TRY_AGAIN };
  }

  backToList(organization.slug);
}

export async function updateCustomer(
  slug: string,
  customerId: string,
  _previous: CustomerState,
  formData: FormData,
): Promise<CustomerState> {
  const organization = await requireModule(slug, manifest.key);
  const { data, errors } = parseCustomer(formData);
  if (errors) return { errors };

  const supabase = await createClient();
  const { error } = await supabase
    .from("customers")
    .update(data)
    .eq("organization_id", organization.id)
    .eq("id", customerId);
  if (error) {
    console.error("No se pudo editar el cliente", { code: error.code });
    return { message: TRY_AGAIN };
  }

  backToList(organization.slug);
}

/** Lo saca de la lista sin borrarlo, para que sus ventas conserven el nombre. */
export async function archiveCustomer(slug: string, customerId: string): Promise<CustomerState> {
  const organization = await requireModule(slug, manifest.key);

  const supabase = await createClient();
  const { error } = await supabase
    .from("customers")
    .update({ archived_at: new Date().toISOString() })
    .eq("organization_id", organization.id)
    .eq("id", customerId);
  if (error) {
    console.error("No se pudo eliminar el cliente", { code: error.code });
    return { message: TRY_AGAIN };
  }

  backToList(organization.slug);
}

function backToList(slug: string): never {
  const path = `/${slug}/clientes`;
  revalidatePath(path);
  redirect(path);
}
