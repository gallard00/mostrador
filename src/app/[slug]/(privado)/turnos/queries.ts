import "server-only";

import { addDays, toTimestamp } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/uuid";

const LIST_COLUMNS = "id, starts_at, status, service_name, customers(name)";

/** Los turnos de un día, por hora. */
export async function listAppointments(organizationId: string, day: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("appointments")
    .select(LIST_COLUMNS)
    .eq("organization_id", organizationId)
    .gte("starts_at", toTimestamp(day, "00:00"))
    .lt("starts_at", toTimestamp(addDays(day, 1), "00:00"))
    .order("starts_at")
    .order("id");
  if (error) throw error;
  return data;
}

export type AppointmentListItem = Awaited<ReturnType<typeof listAppointments>>[number];

/** Los que se pidieron por el link y esperan respuesta, de cualquier día que no pasó. */
export async function listPendingAppointments(organizationId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("appointments")
    .select(LIST_COLUMNS)
    .eq("organization_id", organizationId)
    .eq("status", "pendiente")
    .gte("starts_at", new Date().toISOString())
    .order("starts_at")
    .order("id");
  if (error) throw error;
  return data;
}

/** Un turno, o null si no existe o es de otro negocio. */
export async function getAppointment(organizationId: string, id: string) {
  if (!isUuid(id)) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("appointments")
    .select(
      "id, starts_at, ends_at, status, service_name, price, booked_online_as, customers(name, phone)",
    )
    .eq("organization_id", organizationId)
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data;
}

/** Los servicios de la lista, por nombre. */
export async function listServices(organizationId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("services")
    .select("id, name, duration_minutes, price")
    .eq("organization_id", organizationId)
    .is("archived_at", null)
    .order("name")
    .order("id");
  if (error) throw error;
  return data;
}

export type Service = Awaited<ReturnType<typeof listServices>>[number];

/** Un servicio de la lista, o null si no existe, es de otro negocio o ya no está. */
export async function getService(organizationId: string, id: string) {
  if (!isUuid(id)) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("services")
    .select("id, name, duration_minutes, price")
    .eq("organization_id", organizationId)
    .eq("id", id)
    .is("archived_at", null)
    .maybeSingle();
  if (error) throw error;
  return data;
}

/** Los horarios y las reservas online. Sin nada guardado, lo mismo que asume la base. */
export async function getBookingSettings(organizationId: string) {
  const supabase = await createClient();
  const [settings, hours] = await Promise.all([
    supabase
      .from("booking_settings")
      .select("capacity, online_enabled")
      .eq("organization_id", organizationId)
      .maybeSingle(),
    supabase
      .from("opening_hours")
      .select("weekday, opens_at, closes_at, reopens_at, recloses_at")
      .eq("organization_id", organizationId)
      .order("weekday"),
  ]);
  if (settings.error) throw settings.error;
  if (hours.error) throw hours.error;
  return {
    capacity: settings.data?.capacity ?? 1,
    onlineEnabled: settings.data?.online_enabled ?? true,
    hours: hours.data,
  };
}

export type BookingSettings = Awaited<ReturnType<typeof getBookingSettings>>;

export async function isClosedDay(organizationId: string, day: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("closed_days")
    .select("day")
    .eq("organization_id", organizationId)
    .eq("day", day)
    .maybeSingle();
  if (error) throw error;
  return data !== null;
}
