import { Plus } from "lucide-react";
import Link from "next/link";

import { manifest } from "@/app/[slug]/(privado)/turnos/manifest";
import { listServices } from "@/app/[slug]/(privado)/turnos/queries";
import { BackLink } from "@/components/back-link";
import { SearchableList } from "@/components/searchable-list";
import { Button } from "@/components/ui/button";
import { formatDuration } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { requireModule } from "@/lib/organizations/membership";

export default async function ServicesPage({ params }: PageProps<"/[slug]/turnos/servicios">) {
  const { slug } = await params;
  const organization = await requireModule(slug, manifest.key);
  const services = await listServices(organization.id);
  const basePath = `/${slug}/turnos/servicios`;

  return (
    <div className="mx-auto max-w-xl">
      <BackLink href={`/${slug}/turnos`}>Turnos</BackLink>
      <div className="mt-4 mb-5 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Servicios</h1>
        <Button asChild>
          <Link href={`${basePath}/nuevo`}>
            <Plus />
            Nuevo servicio
          </Link>
        </Button>
      </div>
      {services.length === 0 ? (
        <p className="text-muted-foreground">
          Todavía no cargaste servicios. Son lo que tus clientes eligen al reservar.
        </p>
      ) : (
        <SearchableList
          rows={services.map(({ id, name, duration_minutes, price }) => ({
            id,
            href: `${basePath}/${id}`,
            title: name,
            detail: [formatDuration(duration_minutes), price !== null && formatMoney(price)]
              .filter(Boolean)
              .join(" · "),
          }))}
          searchLabel="Buscar servicio"
          placeholder="Buscar por nombre"
          emptyMessage="No hay servicios que coincidan."
        />
      )}
    </div>
  );
}
