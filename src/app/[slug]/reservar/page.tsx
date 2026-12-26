import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";

import { BookingForm } from "@/app/[slug]/reservar/_components/booking-form";
import { ServiceStep, type BookingService } from "@/app/[slug]/reservar/_components/service-step";
import { TimeStep } from "@/app/[slug]/reservar/_components/time-step";
import {
  getBookingPage,
  listBookingServices,
  listBookingSlots,
  requestAppointment,
} from "@/app/[slug]/reservar/actions";
import { groupByDay } from "@/app/[slug]/reservar/slots";
import { BackLink } from "@/components/back-link";
import { FormMessage } from "@/components/form-message";
import { ResetOnVisit } from "@/components/reset-on-visit";
import { formatDay } from "@/lib/dates";

type BookingPageProps = PageProps<"/[slug]/reservar">;

// La piden el título y la página: así se consulta una sola vez.
const loadPage = cache(getBookingPage);

export async function generateMetadata({ params }: BookingPageProps): Promise<Metadata> {
  const { slug } = await params;
  const page = await loadPage(slug);
  return { title: { absolute: page ? `Reservar turno · ${page.name}` : "Página no encontrada" } };
}

/**
 * La reserva en tres pasos: servicio, horario y datos. Lo elegido va en la URL, así el botón
 * de volver del celular vuelve al paso anterior.
 */
export default async function BookingPage({ params, searchParams }: BookingPageProps) {
  const [{ slug }, { servicio, dia, hora }] = await Promise.all([params, searchParams]);
  const page = await loadPage(slug);
  if (!page) notFound();

  const services = page.is_open ? await listBookingServices(slug) : [];
  const service = services.find(({ id }) => id === servicio);
  const basePath = `/${slug}/reservar`;

  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-5 py-8">
      <p className="text-muted-foreground">Reservar turno</p>
      <h1 className="mb-6 text-2xl font-semibold tracking-tight break-words">{page.name}</h1>
      {services.length === 0 && (
        <p>Por ahora no se puede reservar desde acá. Comunicate con el negocio.</p>
      )}
      {services.length > 0 && !service && <ServiceStep basePath={basePath} services={services} />}
      {service && (
        <ScheduleSteps
          slug={slug}
          organizationName={page.name}
          basePath={basePath}
          service={service}
          day={dia}
          time={hora}
        />
      )}
    </main>
  );
}

type SearchParam = string | string[] | undefined;

type ScheduleStepsProps = {
  slug: string;
  organizationName: string;
  basePath: string;
  service: BookingService;
  day: SearchParam;
  time: SearchParam;
};

/** Con el servicio elegido: el horario y, después, los datos de quien reserva. */
async function ScheduleSteps({
  slug,
  organizationName,
  basePath,
  service,
  day,
  time,
}: ScheduleStepsProps) {
  const days = groupByDay(await listBookingSlots(slug, service.id));
  const [firstDay] = days.keys();
  if (!firstDay) {
    return (
      <>
        <BackLink href={basePath}>Elegir otro servicio</BackLink>
        <p className="mt-4">
          No quedan turnos para {service.name} en los próximos 30 días. Comunicate con el negocio.
        </p>
      </>
    );
  }

  const selectedDay = typeof day === "string" && days.has(day) ? day : firstDay;
  const slot = day === selectedDay && days.get(selectedDay)?.find((slot) => slot.time === time);
  const serviceHref = `${basePath}?servicio=${service.id}`;

  if (!slot) {
    return (
      <>
        <BackLink href={basePath}>Elegir otro servicio</BackLink>
        <p className="mt-2 mb-6 text-lg font-medium break-words">{service.name}</p>
        {time && (
          <div className="mb-6">
            <FormMessage>Ese horario ya no está libre. Elegí otro.</FormMessage>
          </div>
        )}
        <TimeStep serviceHref={serviceHref} days={days} selectedDay={selectedDay} />
      </>
    );
  }

  return (
    <>
      <BackLink href={`${serviceHref}&dia=${selectedDay}`}>Elegir otro horario</BackLink>
      <p className="mt-2 text-lg font-medium break-words">{service.name}</p>
      <p className="mb-6 text-lg first-letter:uppercase">
        {formatDay(selectedDay)} a las {slot.time}
      </p>
      <ResetOnVisit>
        <BookingForm
          action={requestAppointment.bind(null, slug, service.id, slot.startsAt)}
          organizationName={organizationName}
        />
      </ResetOnVisit>
    </>
  );
}
