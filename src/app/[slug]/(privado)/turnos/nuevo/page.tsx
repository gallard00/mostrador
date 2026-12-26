import { redirect } from "next/navigation";

import { AppointmentForm } from "@/app/[slug]/(privado)/turnos/_components/appointment-form";
import { bookAppointment } from "@/app/[slug]/(privado)/turnos/actions";
import { manifest } from "@/app/[slug]/(privado)/turnos/manifest";
import { listServices } from "@/app/[slug]/(privado)/turnos/queries";
import { BackLink } from "@/components/back-link";
import { ResetOnVisit } from "@/components/reset-on-visit";
import { listCustomers } from "@/lib/customers/queries";
import { isDay, today } from "@/lib/dates";
import { requireModule } from "@/lib/organizations/membership";

export default async function NewAppointmentPage({
  params,
  searchParams,
}: PageProps<"/[slug]/turnos/nuevo">) {
  const [{ slug }, { dia }] = await Promise.all([params, searchParams]);
  const organization = await requireModule(slug, manifest.key);
  const [services, customers] = await Promise.all([
    listServices(organization.id),
    listCustomers(organization.id),
  ]);
  // Sin servicios no se puede dar un turno: esa pantalla explica cómo cargarlos.
  if (services.length === 0) redirect(`/${slug}/turnos`);
  const day = typeof dia === "string" && isDay(dia) ? dia : today();

  return (
    <div className="mx-auto max-w-xl">
      <BackLink href={`/${slug}/turnos?dia=${day}`}>Turnos</BackLink>
      <h1 className="mt-4 mb-6 text-2xl font-semibold tracking-tight">Nuevo turno</h1>
      <ResetOnVisit>
        <AppointmentForm
          action={bookAppointment.bind(null, slug)}
          services={services}
          customers={customers}
          defaultDay={day}
        />
      </ResetOnVisit>
    </div>
  );
}
