import { notFound } from "next/navigation";

import { ServiceForm } from "@/app/[slug]/(privado)/turnos/_components/service-form";
import { archiveService, updateService } from "@/app/[slug]/(privado)/turnos/actions";
import { manifest } from "@/app/[slug]/(privado)/turnos/manifest";
import { getService } from "@/app/[slug]/(privado)/turnos/queries";
import { BackLink } from "@/components/back-link";
import { ConfirmForm } from "@/components/confirm-form";
import { ResetOnVisit } from "@/components/reset-on-visit";
import { requireModule } from "@/lib/organizations/membership";

export default async function ServicePage({
  params,
}: PageProps<"/[slug]/turnos/servicios/[id]">) {
  const { slug, id } = await params;
  const organization = await requireModule(slug, manifest.key);
  const service = await getService(organization.id, id);
  if (!service) notFound();

  return (
    <div className="mx-auto max-w-xl">
      <BackLink href={`/${slug}/turnos/servicios`}>Servicios</BackLink>
      <h1 className="mt-4 mb-6 text-2xl font-semibold tracking-tight break-words">
        {service.name}
      </h1>
      <ResetOnVisit>
        <ServiceForm action={updateService.bind(null, slug, service.id)} service={service} />
        <div className="mt-10">
          <ConfirmForm
            action={archiveService.bind(null, slug, service.id)}
            label="Eliminar servicio"
            question="Ya no se va a poder reservar. Los turnos que diste no cambian."
            confirmLabel="Sí, eliminar"
          />
        </div>
      </ResetOnVisit>
    </div>
  );
}
