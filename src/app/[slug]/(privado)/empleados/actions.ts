"use server";

import { revalidatePath } from "next/cache";

import { getEmployee } from "@/app/[slug]/(privado)/empleados/queries";
import { parseEmployee, type EmployeeErrors } from "@/app/[slug]/(privado)/empleados/schema";
import type { PasswordResetState } from "@/components/password-reset-form";
import { createAccount, deleteAccount, resetPassword } from "@/lib/auth/accounts";
import type { AccountAccess } from "@/lib/organizations/access";
import { requireOwner } from "@/lib/organizations/membership";
import { getOrganizationUrl } from "@/lib/organizations/url";
import { createClient } from "@/lib/supabase/server";

export type NewEmployeeState = {
  errors?: EmployeeErrors;
  message?: string;
  created?: AccountAccess;
};

const TRY_AGAIN = "No pudimos guardar el cambio. Probá de nuevo en un momento.";

export async function createEmployee(
  slug: string,
  _previous: NewEmployeeState,
  formData: FormData,
): Promise<NewEmployeeState> {
  const organization = await requireOwner(slug);
  const { data, errors } = parseEmployee(formData);
  if (errors) return { errors };

  // Como en el alta de un negocio: la cuenta la crea Auth, que no entra en la
  // transacción de Postgres, y si después algo falla se borra.
  const account = await createAccount(data);
  if (!account.ok) {
    return account.reason === "email_taken"
      ? {
          errors: {
            email: "Ya hay una cuenta con ese email. Si trabajó acá antes, buscalo en la lista.",
          },
        }
      : { message: TRY_AGAIN };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("add_employee", {
    p_organization_id: organization.id,
    p_user_id: account.userId,
  });
  if (error) {
    await deleteAccount(account.userId);
    console.error("No se pudo sumar al empleado", { code: error.code });
    return { message: TRY_AGAIN };
  }

  revalidatePath(`/${organization.slug}/empleados`);
  return {
    created: {
      organizationName: organization.name,
      url: await getOrganizationUrl(organization.slug),
      email: data.email,
      temporaryPassword: account.temporaryPassword,
    },
  };
}

export async function setEmployeeAccess(
  slug: string,
  employeeId: string,
  active: boolean,
): Promise<{ message?: string }> {
  const organization = await requireOwner(slug);

  const supabase = await createClient();
  const { error } = await supabase.rpc("set_employee_access", {
    p_organization_id: organization.id,
    p_user_id: employeeId,
    p_active: active,
  });
  if (error) {
    console.error("No se pudo cambiar el acceso", { code: error.code });
    return { message: TRY_AGAIN };
  }

  revalidatePath(`/${organization.slug}/empleados`, "layout");
  return {};
}

export async function resetEmployeePassword(
  slug: string,
  employeeId: string,
): Promise<PasswordResetState> {
  const organization = await requireOwner(slug);

  // La clave secreta puede cambiarle la contraseña a cualquiera: la base confirma antes
  // que la cuenta es de un empleado de este negocio y que no abre nada más.
  const supabase = await createClient();
  const { data: allowed, error } = await supabase.rpc("can_reset_employee_password", {
    p_organization_id: organization.id,
    p_user_id: employeeId,
  });
  if (error) console.error("No se pudo controlar el permiso", { code: error.code });
  if (!allowed) return { message: TRY_AGAIN };

  const employee = await getEmployee(organization.id, employeeId);
  if (!employee) return { message: TRY_AGAIN };
  const temporaryPassword = await resetPassword(employee.id);
  if (!temporaryPassword) return { message: TRY_AGAIN };

  return {
    access: {
      organizationName: organization.name,
      url: await getOrganizationUrl(organization.slug),
      email: employee.email,
      temporaryPassword,
    },
  };
}
