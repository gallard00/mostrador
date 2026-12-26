import { Plus } from "lucide-react";
import Link from "next/link";

import { manifest } from "@/app/[slug]/(privado)/clientes/manifest";
import { SearchableList } from "@/components/searchable-list";
import { Button } from "@/components/ui/button";
import { listCustomers } from "@/lib/customers/queries";
import { requireModule } from "@/lib/organizations/membership";

export default async function ClientesPage({ params }: PageProps<"/[slug]/clientes">) {
  const { slug } = await params;
  const organization = await requireModule(slug, manifest.key);
  const customers = await listCustomers(organization.id);
  const basePath = `/${slug}/clientes`;

  return (
    <>
      <div className="mb-5 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">{manifest.name}</h1>
        <Button asChild>
          <Link href={`${basePath}/nuevo`}>
            <Plus />
            Nuevo cliente
          </Link>
        </Button>
      </div>
      {customers.length === 0 ? (
        <p className="text-muted-foreground">
          Todavía no cargaste clientes. Con el nombre alcanza para empezar.
        </p>
      ) : (
        <SearchableList
          rows={customers.map(({ id, name, phone }) => ({
            id,
            href: `${basePath}/${id}`,
            title: name,
            detail: phone,
          }))}
          searchLabel="Buscar cliente"
          placeholder="Buscar por nombre o teléfono"
          emptyMessage="No hay clientes que coincidan."
        />
      )}
    </>
  );
}
