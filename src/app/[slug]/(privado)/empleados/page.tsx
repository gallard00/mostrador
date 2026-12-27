import { Plus } from "lucide-react";
import Link from "next/link";

import { listEmployees } from "@/app/[slug]/(privado)/empleados/queries";
import { SearchableList } from "@/components/searchable-list";
import { Button } from "@/components/ui/button";
import { requireOwner } from "@/lib/organizations/membership";

export default async function EmployeesPage({ params }: PageProps<"/[slug]/empleados">) {
  const { slug } = await params;
  const organization = await requireOwner(slug);
  const employees = await listEmployees(organization.id);
  const basePath = `/${slug}/empleados`;

  return (
    <div className="mx-auto max-w-xl">
      <div className="mb-5 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Empleados</h1>
        <Button asChild>
          <Link href={`${basePath}/nuevo`}>
            <Plus />
            Nuevo empleado
          </Link>
        </Button>
      </div>
      {employees.length === 0 ? (
        <p className="text-muted-foreground">
          Todavía no sumaste a nadie. Cada empleado entra con su propio email y su contraseña.
        </p>
      ) : (
        <SearchableList
          rows={employees.map(({ id, name, email, active }) => ({
            id,
            href: `${basePath}/${id}`,
            title: name,
            detail: email,
            aside: !active && (
              <span className="shrink-0 text-sm text-muted-foreground">Sin acceso</span>
            ),
          }))}
          searchLabel="Buscar empleado"
          placeholder="Buscar por nombre o email"
          emptyMessage="No hay empleados que coincidan."
        />
      )}
    </div>
  );
}
