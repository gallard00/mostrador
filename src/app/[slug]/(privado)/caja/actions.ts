"use server";

import type { PostgrestError } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { manifest } from "@/app/[slug]/(privado)/caja/manifest";
import {
  parseCashCount,
  parseSale,
  parseWithdrawal,
  type CashCountErrors,
  type SaleErrors,
  type WithdrawalErrors,
} from "@/app/[slug]/(privado)/caja/schema";
import { addMoney } from "@/lib/money";
import { requireModule } from "@/lib/organizations/membership";
import { createClient } from "@/lib/supabase/server";

export type CashCountState = { errors?: CashCountErrors; message?: string };
export type SaleState = {
  errors?: SaleErrors;
  message?: string;
  /** Lo que se cobró y lo que quedó fiado. */
  registered?: { id: string; collected: number; credited: number };
};

export type WithdrawalState = { errors?: WithdrawalErrors; message?: string };

const TRY_AGAIN = "No pudimos guardar el cambio. Probá de nuevo en un momento.";
const UNIQUE_VIOLATION = "23505";

/** Los errores que levantan las funciones de la base (ver las migraciones de Caja, Productos, Fiado y Retiros). */
const MESSAGE_BY_CODE: Record<string, string> = {
  MC001: "La caja ya está cerrada.",
  MC002: "Ese cliente ya no está en la lista. Elegí otro o cobrá sin cliente.",
  MC003: "Un producto ya no está en la lista. Sacalo de la venta y probá de nuevo.",
  MC004: "Elegí a quién le fiás.",
  MC006: "No hay tanto efectivo en la caja. Revisá el monto.",
};

export async function openSession(
  slug: string,
  _previous: CashCountState,
  formData: FormData,
): Promise<CashCountState> {
  const organization = await requireModule(slug, manifest.key);
  const { data, errors } = parseCashCount(formData);
  if (errors) return { errors };

  const supabase = await createClient();
  const { error } = await supabase
    .from("cash_sessions")
    .insert({ organization_id: organization.id, opening_amount: data.amount });
  // Repetida: otra persona la abrió recién. La pantalla se actualiza y muestra esa.
  if (error && error.code !== UNIQUE_VIOLATION) return { message: describeError(error) };

  revalidateCaja(slug);
  return {};
}

export async function registerSale(
  slug: string,
  _previous: SaleState,
  formData: FormData,
): Promise<SaleState> {
  const organization = await requireModule(slug, manifest.key);
  const { data: sale, errors } = parseSale(formData);
  if (errors) return { errors };

  const supabase = await createClient();
  const { data: id, error } = await supabase.rpc("register_sale", {
    p_organization_id: organization.id,
    p_payments: sale.payments,
    p_customer_id: sale.customerId,
    p_description: sale.description,
    p_items: sale.items.map(({ productId, quantity }) => ({ product_id: productId, quantity })),
  });
  // También si falla: si otra persona cerró la caja, la pantalla pasa a mostrarla cerrada.
  revalidateCaja(slug);
  if (error) return { message: describeError(error) };

  const sumAmounts = (payments: typeof sale.payments) =>
    addMoney(...payments.map(({ amount }) => amount));
  return {
    registered: {
      id,
      collected: sumAmounts(sale.payments.filter(({ method }) => method !== "fiado")),
      credited: sumAmounts(sale.payments.filter(({ method }) => method === "fiado")),
    },
  };
}

export async function voidSale(slug: string, saleId: string): Promise<{ message?: string }> {
  await requireModule(slug, manifest.key);

  const supabase = await createClient();
  const { error } = await supabase.rpc("void_sale", { p_sale_id: saleId });
  if (error) return { message: describeError(error) };

  revalidateCaja(slug);
  redirect(`/${slug}/caja`);
}

export async function registerWithdrawal(
  slug: string,
  _previous: WithdrawalState,
  formData: FormData,
): Promise<WithdrawalState> {
  const organization = await requireModule(slug, manifest.key);
  const { data, errors } = parseWithdrawal(formData);
  if (errors) return { errors };

  const supabase = await createClient();
  const { error } = await supabase.rpc("register_withdrawal", {
    p_organization_id: organization.id,
    p_amount: data.amount,
    p_description: data.description,
  });
  // También si falla: si otra persona retiró antes, la pantalla muestra lo que queda.
  revalidateCaja(slug);
  if (error) return { message: describeError(error) };

  redirect(`/${slug}/caja`);
}

export async function voidWithdrawal(
  slug: string,
  withdrawalId: string,
): Promise<{ message?: string }> {
  await requireModule(slug, manifest.key);

  const supabase = await createClient();
  const { error } = await supabase.rpc("void_withdrawal", { p_withdrawal_id: withdrawalId });
  if (error) return { message: describeError(error) };

  revalidateCaja(slug);
  redirect(`/${slug}/caja`);
}

export async function closeSession(
  slug: string,
  sessionId: string,
  _previous: CashCountState,
  formData: FormData,
): Promise<CashCountState> {
  await requireModule(slug, manifest.key);
  const { data, errors } = parseCashCount(formData);
  if (errors) return { errors };

  const supabase = await createClient();
  const { error } = await supabase.rpc("close_cash_session", {
    p_session_id: sessionId,
    p_counted_amount: data.amount,
  });
  if (error) return { message: describeError(error) };

  revalidateCaja(slug);
  redirect(`/${slug}/caja/cierres/${sessionId}`);
}

function revalidateCaja(slug: string) {
  revalidatePath(`/${slug}/caja`, "layout");
}

function describeError(error: PostgrestError) {
  const known = MESSAGE_BY_CODE[error.code];
  if (known) return known;
  console.error("Falló una operación de Caja", { code: error.code, message: error.message });
  return TRY_AGAIN;
}
