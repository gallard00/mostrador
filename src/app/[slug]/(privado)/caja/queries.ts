import "server-only";

import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/uuid";

/** Tope de ventas y de cierres que muestra una pantalla. */
export const LIST_LIMIT = 200;

const SESSION_COLUMNS =
  "id, opened_at, opening_amount, closed_at, expected_amount, counted_amount, difference";
const SALE_COLUMNS =
  "id, session_id, total, description, created_at, voided_at, customers(name), payments(method, amount), sale_items(product_id, name, unit, unit_price, quantity)";

const WITHDRAWAL_COLUMNS = "id, session_id, amount, description, created_at, voided_at";

/** La caja abierta del negocio, o null si está cerrada. */
export async function getOpenSession(organizationId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("cash_sessions")
    .select(SESSION_COLUMNS)
    .eq("organization_id", organizationId)
    .is("closed_at", null)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function getSession(organizationId: string, id: string) {
  if (!isUuid(id)) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("cash_sessions")
    .select(SESSION_COLUMNS)
    .eq("organization_id", organizationId)
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export type CashSession = NonNullable<Awaited<ReturnType<typeof getSession>>>;

/** Los últimos cierres, del más nuevo al más viejo. */
export async function listClosedSessions(organizationId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("cash_sessions")
    .select(SESSION_COLUMNS)
    .eq("organization_id", organizationId)
    .not("closed_at", "is", null)
    .order("opened_at", { ascending: false })
    .limit(LIST_LIMIT);
  if (error) throw error;
  return data;
}

/**
 * Lo vendido, lo cobrado con cada medio, los pagos de lo fiado, lo que se retiró y el
 * efectivo que tiene que haber. Lo suma la base.
 */
export async function getSessionTotals(sessionId: string) {
  const supabase = await createClient();
  const [totals, payments, creditPayments, withdrawn] = await Promise.all([
    supabase.rpc("cash_session_totals", { p_session_id: sessionId }).single(),
    supabase.rpc("cash_session_payments", { p_session_id: sessionId }),
    supabase.rpc("cash_session_credit_payments", { p_session_id: sessionId }),
    supabase.rpc("cash_session_withdrawn", { p_session_id: sessionId }),
  ]);
  if (totals.error) throw totals.error;
  if (payments.error) throw payments.error;
  if (creditPayments.error) throw creditPayments.error;
  if (withdrawn.error) throw withdrawn.error;
  return {
    ...totals.data,
    payments: payments.data,
    creditPayments: creditPayments.data,
    withdrawn: withdrawn.data,
  };
}

export type SessionTotals = Awaited<ReturnType<typeof getSessionTotals>>;

/** Las últimas ventas de una caja, de la más nueva a la más vieja. */
export async function listSales(sessionId: string, limit = LIST_LIMIT) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("sales")
    .select(SALE_COLUMNS)
    .eq("session_id", sessionId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data;
}

export type SaleListItem = Awaited<ReturnType<typeof listSales>>[number];

export async function getSale(organizationId: string, id: string) {
  if (!isUuid(id)) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("sales")
    .select(`${SALE_COLUMNS}, cash_sessions(closed_at)`)
    .eq("organization_id", organizationId)
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data;
}

/** Los últimos retiros de una caja, del más nuevo al más viejo. */
export async function listWithdrawals(sessionId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("cash_withdrawals")
    .select(WITHDRAWAL_COLUMNS)
    .eq("session_id", sessionId)
    .order("created_at", { ascending: false })
    .limit(LIST_LIMIT);
  if (error) throw error;
  return data;
}

export async function getWithdrawal(organizationId: string, id: string) {
  if (!isUuid(id)) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("cash_withdrawals")
    .select(`${WITHDRAWAL_COLUMNS}, cash_sessions(closed_at)`)
    .eq("organization_id", organizationId)
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data;
}
