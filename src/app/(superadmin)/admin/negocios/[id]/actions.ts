"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { getAccounts, resetPassword } from "@/lib/auth/accounts";
import { requireSuperadmin } from "@/lib/auth/session";
import type { OwnerAccess } from "@/lib/organizations/access";
import { getOrganization } from "@/lib/organizations/queries";
import { getOrganizationUrl } from "@/lib/organizations/url";
import { Constants } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

export type SaveState = { saved?: boolean; message?: string };
export type ResetPasswordState = { access?: OwnerAccess; message?: string };

const TRY_AGAIN = "No pudimos guardar el cambio. Probá de nuevo en un momento.";

// Los argumentos de una Server Action llegan desde el navegador: se validan como
// cualquier request, aunque el formulario los mande fijos.
const idSchema = z.uuid();
const statusSchema = z.enum(Constants.public.Enums.organization_status);

export async function saveModules(
  organizationId: string,
  _previous: SaveState,
  formData: FormData,
): Promise<SaveState> {
  await requireSuperadmin();
  const modules = z.array(z.string()).parse(formData.getAll("modules"));

  const supabase = await createClient();
  const { error } = await supabase.rpc("set_organization_modules", {
    p_organization_id: idSchema.parse(organizationId),
    p_module_keys: modules,
  });
  if (error) {
    console.error("No se pudieron guardar los módulos", { code: error.code });
    return { message: TRY_AGAIN };
  }

  revalidatePath("/admin", "layout");
  return { saved: true };
}

export async function changeStatus(
  organizationId: string,
  status: string,
): Promise<SaveState> {
  await requireSuperadmin();

  const supabase = await createClient();
  const { error } = await supabase
    .from("organizations")
    .update({ status: statusSchema.parse(status) })
    .eq("id", idSchema.parse(organizationId));
  if (error) {
    console.error("No se pudo cambiar el estado", { code: error.code });
    return { message: TRY_AGAIN };
  }

  revalidatePath("/admin", "layout");
  return { saved: true };
}

export async function resetOwnerPassword(
  organizationId: string,
  ownerId: string,
): Promise<ResetPasswordState> {
  await requireSuperadmin();

  const organization = await getOrganization(idSchema.parse(organizationId));
  // La clave secreta puede cambiarle la contraseña a cualquiera: acá se limita a
  // quienes administran este negocio.
  if (!organization?.adminIds.includes(ownerId)) return { message: TRY_AGAIN };

  const [owner] = await getAccounts([ownerId]);
  const temporaryPassword = await resetPassword(ownerId);
  if (!owner || !temporaryPassword) return { message: TRY_AGAIN };

  return {
    access: {
      organizationName: organization.name,
      url: await getOrganizationUrl(organization.slug),
      email: owner.email,
      temporaryPassword,
    },
  };
}
