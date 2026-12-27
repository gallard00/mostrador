"use server";

import type { PostgrestError } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";

import {
  parseNewOrganization,
  type NewOrganizationErrors,
} from "@/app/(superadmin)/admin/nuevo/schema";
import { createAccount, deleteAccount } from "@/lib/auth/accounts";
import { requireSuperadmin } from "@/lib/auth/session";
import type { AccountAccess } from "@/lib/organizations/access";
import { getOrganizationUrl } from "@/lib/organizations/url";
import { createClient } from "@/lib/supabase/server";

export type NewOrganizationState = {
  errors?: NewOrganizationErrors;
  message?: string;
  created?: AccountAccess;
};

const UNEXPECTED_ERROR = "No pudimos crear el negocio. Probá de nuevo en un momento.";
const UNIQUE_VIOLATION = "23505";

export async function createOrganization(
  _previous: NewOrganizationState,
  formData: FormData,
): Promise<NewOrganizationState> {
  await requireSuperadmin();

  const { data, errors } = parseNewOrganization(formData);
  if (errors) return { errors };

  // La cuenta va primero porque la crea otro servicio (Auth) y no entra en la
  // transacción de Postgres. Si después falla el negocio, se borra: así nunca
  // queda un negocio sin dueño.
  const account = await createAccount({ name: data.ownerName, email: data.ownerEmail });
  if (!account.ok) {
    return account.reason === "email_taken"
      ? { errors: { ownerEmail: "Ya hay una cuenta con ese email. Usá otro." } }
      : { message: UNEXPECTED_ERROR };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("create_organization", {
    p_name: data.name,
    p_slug: data.slug,
    p_business_type: data.businessType,
    p_module_keys: data.modules,
    p_owner_id: account.userId,
  });
  if (error) {
    await deleteAccount(account.userId);
    return describeDatabaseError(error);
  }

  revalidatePath("/admin");
  return {
    created: {
      organizationName: data.name,
      url: await getOrganizationUrl(data.slug),
      email: data.ownerEmail,
      temporaryPassword: account.temporaryPassword,
    },
  };
}

function describeDatabaseError(error: PostgrestError): NewOrganizationState {
  if (error.code === UNIQUE_VIOLATION) {
    return { errors: { slug: "Ese link ya lo usa otro negocio. Elegí otro." } };
  }
  console.error("No se pudo crear el negocio", { code: error.code, message: error.message });
  return { message: UNEXPECTED_ERROR };
}
