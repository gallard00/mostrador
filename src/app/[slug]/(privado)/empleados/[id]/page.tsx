import { notFound } from "next/navigation";

import { RestoreAccessForm } from "@/app/[slug]/(privado)/empleados/_components/restore-access-form";
import {
  resetEmployeePassword,
  setEmployeeAccess,
} from "@/app/[slug]/(privado)/empleados/actions";
import { getEmployee } from "@/app/[slug]/(privado)/empleados/queries";
import { BackLink } from "@/components/back-link";
import { ConfirmForm } from "@/components/confirm-form";
import { PasswordResetForm } from "@/components/password-reset-form";
import { ResetOnVisit } from "@/components/reset-on-visit";
import { requireOwner } from "@/lib/organizations/membership";

export default async function EmployeePage({ params }: PageProps<"/[slug]/empleados/[id]">) {
  const { slug, id } = await params;
  const organization = await requireOwner(slug);
  const employee = await getEmployee(organization.id, id);
  if (!employee) notFound();

  return (
    <div className="mx-auto max-w-xl">
      <BackLink href={`/${slug}/empleados`}>Empleados</BackLink>
      <h1 className="mt-4 text-2xl font-semibold tracking-tight break-words">{employee.name}</h1>
      <p className="mt-1 mb-8 break-all text-muted-foreground">{employee.email}</p>

      {employee.active ? (
        <div className="grid gap-10">
          <PasswordResetForm action={resetEmployeePassword.bind(null, slug, employee.id)} />
          <ResetOnVisit>
            <ConfirmForm
              action={setEmployeeAccess.bind(null, slug, employee.id, false)}
              label="Quitar el acceso"
              question="No va a poder entrar más. Lo que registró no se borra, y podés devolverle el acceso cuando quieras."
              confirmLabel="Sí, quitar"
            />
          </ResetOnVisit>
        </div>
      ) : (
        <div className="grid gap-4">
          <p>No tiene acceso. Si se lo devolvés, entra con la misma contraseña de antes.</p>
          <RestoreAccessForm action={setEmployeeAccess.bind(null, slug, employee.id, true)} />
        </div>
      )}
    </div>
  );
}
