import { Plus } from "lucide-react";
import Link from "next/link";

import { ActionButton } from "@/app/[slug]/(privado)/turnos/_components/action-button";
import { AppointmentList } from "@/app/[slug]/(privado)/turnos/_components/appointment-list";
import { DayNavigator } from "@/app/[slug]/(privado)/turnos/_components/day-navigator";
import { setDayClosed } from "@/app/[slug]/(privado)/turnos/actions";
import { manifest } from "@/app/[slug]/(privado)/turnos/manifest";
import {
  getBookingSettings,
  isClosedDay,
  listAppointments,
  listPendingAppointments,
  listServices,
} from "@/app/[slug]/(privado)/turnos/queries";
import { Button } from "@/components/ui/button";
import { isDay, today as getToday } from "@/lib/dates";
import { requireModule } from "@/lib/organizations/membership";

export default async function TurnosPage({ params, searchParams }: PageProps<"/[slug]/turnos">) {
  const [{ slug }, { dia }] = await Promise.all([params, searchParams]);
  const organization = await requireModule(slug, manifest.key);
  const today = getToday();
  const day = typeof dia === "string" && isDay(dia) ? dia : today;
  const basePath = `/${slug}/turnos`;

  const [appointments, pending, services, settings, isClosed] = await Promise.all([
    listAppointments(organization.id, day),
    listPendingAppointments(organization.id),
    listServices(organization.id),
    getBookingSettings(organization.id),
    isClosedDay(organization.id, day),
  ]);

  return (
    <div className="mx-auto max-w-xl">
      <div className="mb-5 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">{manifest.name}</h1>
        {services.length > 0 && (
          <Button asChild>
            <Link href={`${basePath}/nuevo?dia=${day}`}>
              <Plus />
              Nuevo turno
            </Link>
          </Button>
        )}
      </div>

      <SetupSteps
        basePath={basePath}
        needsServices={services.length === 0}
        needsHours={settings.hours.length === 0}
      />

      {pending.length > 0 && (
        <section className="mb-8">
          <h2 className="mb-3 text-lg font-semibold">Para confirmar</h2>
          <AppointmentList basePath={basePath} appointments={pending} showDay />
        </section>
      )}

      <section className="grid gap-4">
        <DayNavigator basePath={basePath} day={day} today={today} />
        {isClosed && (
          <p className="rounded-md bg-muted px-3 py-2.5 text-sm">
            Este día no atendés: nadie puede reservar por el link.
          </p>
        )}
        {appointments.length > 0 ? (
          <AppointmentList basePath={basePath} appointments={appointments} />
        ) : (
          <p className="py-4 text-center text-muted-foreground">No hay turnos.</p>
        )}
        {day >= today && (
          // Con otra key por día: si no, el error de un día se vería en el siguiente.
          <ActionButton
            key={day}
            action={setDayClosed.bind(null, slug, day, !isClosed)}
            variant="outline"
          >
            {isClosed ? "Volver a atender este día" : "No atiendo este día"}
          </ActionButton>
        )}
      </section>

      <div className="mt-8 grid gap-2 border-t pt-6 sm:grid-cols-2">
        <Button asChild variant="outline" size="lg">
          <Link href={`${basePath}/servicios`}>Servicios</Link>
        </Button>
        <Button asChild variant="outline" size="lg">
          <Link href={`${basePath}/horarios`}>Horarios y link</Link>
        </Button>
      </div>
    </div>
  );
}

type SetupStepsProps = { basePath: string; needsServices: boolean; needsHours: boolean };

/** Lo que falta para empezar. Desaparece cuando está todo. */
function SetupSteps({ basePath, needsServices, needsHours }: SetupStepsProps) {
  if (!needsServices && !needsHours) return null;

  return (
    <section className="mb-8 grid gap-3 rounded-lg border bg-card p-4">
      <h2 className="text-lg font-semibold">Para empezar</h2>
      {needsServices && (
        <>
          <p className="text-muted-foreground">Cargá qué hacés y cuánto dura cada cosa.</p>
          <Button asChild size="lg">
            <Link href={`${basePath}/servicios/nuevo`}>Cargar un servicio</Link>
          </Button>
        </>
      )}
      {needsHours && (
        <>
          <p className="text-muted-foreground">
            Con tus horarios cargados, tus clientes pueden reservar solos desde un link.
          </p>
          <Button asChild size="lg" variant={needsServices ? "outline" : "default"}>
            <Link href={`${basePath}/horarios`}>Cargar los horarios</Link>
          </Button>
        </>
      )}
    </section>
  );
}
