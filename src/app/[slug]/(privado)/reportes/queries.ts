import "server-only";

import type { DayRange } from "@/app/[slug]/(privado)/reportes/period";
import { createClient } from "@/lib/supabase/server";

/** Cuántos productos o servicios entran en un ranking. */
const RANKING_SIZE = 5;

// Todas las cuentas las hace la base: acá solo se piden.

export async function getSalesSummary(organizationId: string, range: DayRange) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .rpc("report_sales_summary", toArgs(organizationId, range))
    .single();
  if (error) throw error;
  return data;
}

/** Una fila por día del período, también los días sin ventas. */
export async function listSalesByDay(organizationId: string, range: DayRange) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc(
    "report_sales_by_day",
    toArgs(organizationId, range),
  );
  if (error) throw error;
  return data;
}

export type DaySales = Awaited<ReturnType<typeof listSalesByDay>>[number];

export async function listPaymentTotals(organizationId: string, range: DayRange) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("report_payments", toArgs(organizationId, range));
  if (error) throw error;
  return data;
}

export async function listTopProducts(organizationId: string, range: DayRange) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("report_top_products", {
    ...toArgs(organizationId, range),
    p_limit: RANKING_SIZE,
  });
  if (error) throw error;
  return data;
}

export async function getAppointmentCounts(organizationId: string, range: DayRange) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .rpc("report_appointments", toArgs(organizationId, range))
    .single();
  if (error) throw error;
  return data;
}

export async function listTopServices(organizationId: string, range: DayRange) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("report_top_services", {
    ...toArgs(organizationId, range),
    p_limit: RANKING_SIZE,
  });
  if (error) throw error;
  return data;
}

function toArgs(organizationId: string, { from, to }: DayRange) {
  return { p_organization_id: organizationId, p_from: from, p_to: to };
}
