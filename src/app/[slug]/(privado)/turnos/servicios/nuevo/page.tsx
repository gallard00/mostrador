import { ServiceForm } from "@/app/[slug]/(privado)/turnos/_components/service-form";
import { createService } from "@/app/[slug]/(privado)/turnos/actions";
import { manifest } from "@/app/[slug]/(privado)/turnos/manifest";
import { BackLink } from "@/components/back-link";
import { ResetOnVisit } from "@/components/reset-on-visit";
import { requireModule } from "@/lib/organizations/membership";

export default async function NewServicePage({
  params,
}: PageProps<"/[slug]/turnos/servicios/nuevo">) {
  const { slug } = await params;
  await requireModule(slug, manifest.key);

  return (
    <div className="mx-auto max-w-xl">
      <BackLink href={`/${slug}/turnos/servicios`}>Servicios</BackLink>
      <h1 className="mt-4 mb-6 text-2xl font-semibold tracking-tight">Nuevo servicio</h1>
      <ResetOnVisit>
        <ServiceForm action={createService.bind(null, slug)} />
      </ResetOnVisit>
    </div>
  );
}
