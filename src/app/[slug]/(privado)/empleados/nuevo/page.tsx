import { EmployeeForm } from "@/app/[slug]/(privado)/empleados/_components/employee-form";
import { createEmployee } from "@/app/[slug]/(privado)/empleados/actions";
import { BackLink } from "@/components/back-link";
import { ResetOnVisit } from "@/components/reset-on-visit";
import { requireOwner } from "@/lib/organizations/membership";

export default async function NewEmployeePage({ params }: PageProps<"/[slug]/empleados/nuevo">) {
  const { slug } = await params;
  await requireOwner(slug);

  return (
    <div className="mx-auto max-w-xl">
      <BackLink href={`/${slug}/empleados`}>Empleados</BackLink>
      <h1 className="mt-4 mb-6 text-2xl font-semibold tracking-tight">Nuevo empleado</h1>
      <ResetOnVisit>
        <EmployeeForm action={createEmployee.bind(null, slug)} />
      </ResetOnVisit>
    </div>
  );
}
