import type { AppointmentStatus } from "@/app/[slug]/(privado)/turnos/status";
import { dayOf, formatDay, formatTime } from "@/lib/dates";

type Appointment = {
  status: AppointmentStatus;
  starts_at: string;
  service_name: string;
  customers: { name: string };
};

/** Lo que se le avisa al cliente por WhatsApp, o null si no hay nada que avisar. */
export function buildAppointmentMessage(
  { status, starts_at, service_name, customers }: Appointment,
  organizationName: string,
) {
  const when = `el ${formatDay(dayOf(starts_at))} a las ${formatTime(starts_at)}`;
  switch (status) {
    case "confirmado":
      return `¡Hola, ${customers.name}! Tu turno en ${organizationName} está confirmado: ${service_name}, ${when}.`;
    case "cancelado":
      return `Hola, ${customers.name}. Tuvimos que cancelar tu turno en ${organizationName}: ${service_name}, ${when}.`;
    default:
      return null;
  }
}
