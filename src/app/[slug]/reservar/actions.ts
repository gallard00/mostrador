"use server";

import type { PostgrestError } from "@supabase/supabase-js";

import { parseBooking, type BookingErrors } from "@/app/[slug]/reservar/schema";
import { createAdminClient } from "@/lib/supabase/admin";
import { isUuid } from "@/lib/uuid";

// Quien reserva no tiene cuenta. En lugar de abrirle la base a cualquiera, estas funciones
// llaman con la clave secreta a las cuatro funciones de Postgres de esta página, que solo
// dan datos públicos y controlan que el negocio tome reservas. También las consultas están
// acá, y no en un queries.ts, porque la clave secreta solo se usa en Server Actions.

export type BookingState = { errors?: BookingErrors; message?: string; requested?: boolean };

const TRY_AGAIN = "No pudimos guardar tu turno. Probá de nuevo en un momento.";

/** Los errores que levanta request_appointment() (ver la migración de Turnos). */
const MESSAGE_BY_CODE: Record<string, string> = {
  MT001: "Ese horario se acaba de ocupar. Volvé atrás y elegí otro.",
  MT003: "Ya pediste varios turnos. Esperá a que te los confirmen para pedir otro.",
};

/** El negocio de un link y si toma reservas, o null si no existe. */
export async function getBookingPage(slug: string) {
  const { data, error } = await createAdminClient()
    .rpc("booking_page", { p_slug: slug })
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function listBookingServices(slug: string) {
  const { data, error } = await createAdminClient().rpc("booking_services", { p_slug: slug });
  if (error) throw error;
  return data;
}

/** Los horarios en que se puede reservar un servicio, de acá a 30 días. */
export async function listBookingSlots(slug: string, serviceId: string) {
  const { data, error } = await createAdminClient()
    .rpc("booking_slots", { p_slug: slug, p_service_id: serviceId });
  if (error) throw error;
  return data.map(({ starts_at }) => starts_at);
}

export async function requestAppointment(
  slug: string,
  serviceId: string,
  startsAt: string,
  _previous: BookingState,
  formData: FormData,
): Promise<BookingState> {
  const { data, errors } = parseBooking(formData);
  if (errors) return { errors };
  if (!isUuid(serviceId)) return { message: TRY_AGAIN };

  const { error } = await createAdminClient().rpc("request_appointment", {
    p_slug: slug,
    p_service_id: serviceId,
    p_starts_at: startsAt,
    p_name: data.name,
    p_phone: data.phone,
  });
  return error ? { message: describeError(error) } : { requested: true };
}

function describeError(error: PostgrestError) {
  const known = MESSAGE_BY_CODE[error.code];
  if (known) return known;
  console.error("Falló una reserva online", { code: error.code, message: error.message });
  return TRY_AGAIN;
}
