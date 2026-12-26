"use server";

import type { PostgrestError } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { manifest } from "@/app/[slug]/(privado)/turnos/manifest";
import {
  parseAppointment,
  parseService,
  parseSettings,
  type AppointmentErrors,
  type ServiceErrors,
  type SettingsErrors,
} from "@/app/[slug]/(privado)/turnos/schema";
import type { AppointmentStatus } from "@/app/[slug]/(privado)/turnos/status";
import { toTimestamp } from "@/lib/dates";
import { requireModule } from "@/lib/organizations/membership";
import { createClient } from "@/lib/supabase/server";

export type AppointmentState = { errors?: AppointmentErrors; message?: string };
export type ServiceState = { errors?: ServiceErrors; message?: string };
export type SettingsState = { errors?: SettingsErrors; message?: string; saved?: boolean };

const TRY_AGAIN = "No pudimos guardar el cambio. Probá de nuevo en un momento.";
const UNIQUE_VIOLATION = "23505";

/** Los errores que levantan las funciones de la base (ver la migración de Turnos). */
const MESSAGE_BY_CODE: Record<string, string> = {
  MT001: "Ya hay un turno a esa hora. Elegí otra.",
  MT002: "Otra persona ya cambió este turno. Volvé a abrirlo.",
  MT004: "Ese servicio ya no está en la lista. Elegí otro.",
  MT005: "Ese cliente ya no está en la lista. Elegí otro.",
};

export async function bookAppointment(
  slug: string,
  _previous: AppointmentState,
  formData: FormData,
): Promise<AppointmentState> {
  const organization = await requireModule(slug, manifest.key);
  const { data, errors } = parseAppointment(formData);
  if (errors) return { errors };

  const { customer } = data;
  const supabase = await createClient();
  const { error } = await supabase.rpc("book_appointment", {
    p_organization_id: organization.id,
    p_service_id: data.serviceId,
    p_starts_at: toTimestamp(data.day, data.time),
    ...("id" in customer
      ? { p_customer_id: customer.id }
      : { p_customer_name: customer.name, p_customer_phone: customer.phone ?? undefined }),
  });
  if (error) return { message: describeError(error) };

  revalidateTurnos(slug);
  redirect(`/${slug}/turnos?dia=${data.day}`);
}

export async function changeStatus(
  slug: string,
  appointmentId: string,
  status: AppointmentStatus,
): Promise<{ message?: string }> {
  await requireModule(slug, manifest.key);

  const supabase = await createClient();
  const { error } = await supabase.rpc("change_appointment_status", {
    p_appointment_id: appointmentId,
    p_status: status,
  });
  // También si falla: si lo cambió otra persona, la pantalla pasa a mostrar cómo quedó.
  revalidateTurnos(slug);
  return error ? { message: describeError(error) } : {};
}

export async function createService(
  slug: string,
  _previous: ServiceState,
  formData: FormData,
): Promise<ServiceState> {
  const organization = await requireModule(slug, manifest.key);
  const { data, errors } = parseService(formData);
  if (errors) return { errors };

  const supabase = await createClient();
  const { error } = await supabase
    .from("services")
    .insert({ ...data, organization_id: organization.id });
  if (error) return { message: describeError(error) };

  backToServices(slug);
}

export async function updateService(
  slug: string,
  serviceId: string,
  _previous: ServiceState,
  formData: FormData,
): Promise<ServiceState> {
  const organization = await requireModule(slug, manifest.key);
  const { data, errors } = parseService(formData);
  if (errors) return { errors };

  const supabase = await createClient();
  const { error } = await supabase
    .from("services")
    .update(data)
    .eq("organization_id", organization.id)
    .eq("id", serviceId);
  if (error) return { message: describeError(error) };

  backToServices(slug);
}

/** Lo saca de la lista sin borrarlo, porque hay turnos que lo usan. */
export async function archiveService(slug: string, serviceId: string): Promise<ServiceState> {
  const organization = await requireModule(slug, manifest.key);

  const supabase = await createClient();
  const { error } = await supabase
    .from("services")
    .update({ archived_at: new Date().toISOString() })
    .eq("organization_id", organization.id)
    .eq("id", serviceId);
  if (error) return { message: describeError(error) };

  backToServices(slug);
}

export async function saveSettings(
  slug: string,
  _previous: SettingsState,
  formData: FormData,
): Promise<SettingsState> {
  const organization = await requireModule(slug, manifest.key);
  const { data, errors } = parseSettings(formData);
  if (errors) return { errors };

  const supabase = await createClient();
  const { error } = await supabase.rpc("save_booking_settings", {
    p_organization_id: organization.id,
    p_capacity: data.capacity,
    p_online_enabled: data.onlineEnabled,
    p_hours: data.hours,
  });
  if (error) return { message: describeError(error) };

  revalidateTurnos(slug);
  return { saved: true };
}

/** Deja de ofrecer un día en las reservas online, o lo vuelve a ofrecer. */
export async function setDayClosed(
  slug: string,
  day: string,
  closed: boolean,
): Promise<{ message?: string }> {
  const organization = await requireModule(slug, manifest.key);
  const row = { organization_id: organization.id, day };

  const supabase = await createClient();
  const { error } = closed
    ? await supabase.from("closed_days").insert(row)
    : await supabase.from("closed_days").delete().match(row);
  // Repetido: otra persona lo cerró recién. Ya está como se pidió.
  if (error && error.code !== UNIQUE_VIOLATION) return { message: describeError(error) };

  revalidateTurnos(slug);
  return {};
}

function backToServices(slug: string): never {
  revalidateTurnos(slug);
  redirect(`/${slug}/turnos/servicios`);
}

function revalidateTurnos(slug: string) {
  revalidatePath(`/${slug}/turnos`, "layout");
}

function describeError(error: PostgrestError) {
  const known = MESSAGE_BY_CODE[error.code];
  if (known) return known;
  console.error("Falló una operación de Turnos", { code: error.code, message: error.message });
  return TRY_AGAIN;
}
