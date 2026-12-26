"use server";

import type { PostgrestError } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { manifest } from "@/app/[slug]/(privado)/fiado/manifest";
import {
  parseCredit,
  parsePayment,
  type CreditErrors,
  type PaymentErrors,
} from "@/app/[slug]/(privado)/fiado/schema";
import { requireModule } from "@/lib/organizations/membership";
import { createClient } from "@/lib/supabase/server";

export type CreditState = { errors?: CreditErrors; message?: string };
export type PaymentState = {
  errors?: PaymentErrors;
  message?: string;
  /** Cuándo se guardó: distinto cada vez, para vaciar los campos. */
  savedAt?: number;
};

const TRY_AGAIN = "No pudimos guardar el cambio. Probá de nuevo en un momento.";

/** Los errores que levantan las funciones de la base (ver las migraciones de Caja y Fiado). */
const MESSAGE_BY_CODE: Record<string, string> = {
  MC001: "La caja está cerrada. Abrila en Caja y volvé a probar.",
  MC002: "Ese cliente ya no está en la lista.",
  MC005: "Es más de lo que debe. Revisá el monto.",
};

export async function addCredit(
  slug: string,
  _previous: CreditState,
  formData: FormData,
): Promise<CreditState> {
  await requireModule(slug, manifest.key);
  const { data, errors } = parseCredit(formData);
  if (errors) return { errors };

  const supabase = await createClient();
  const { error } = await supabase.rpc("add_credit", {
    p_customer_id: data.customerId,
    p_amount: data.amount,
    p_description: data.description,
  });
  if (error) return { message: describeError(error) };

  backToAccount(slug, data.customerId);
}

export async function registerPayment(
  slug: string,
  customerId: string,
  _previous: PaymentState,
  formData: FormData,
): Promise<PaymentState> {
  await requireModule(slug, manifest.key);
  const { data, errors } = parsePayment(formData);
  if (errors) return { errors };

  const supabase = await createClient();
  const { error } = await supabase.rpc("register_credit_payment", {
    p_customer_id: customerId,
    p_amount: data.amount,
    p_method: data.method,
  });
  // También si falla: si otra persona ya le cobró, la pantalla muestra lo que debe ahora.
  revalidatePath(`/${slug}/fiado`, "layout");
  if (error) return { message: describeError(error) };
  return { savedAt: Date.now() };
}

export async function voidMovement(
  slug: string,
  customerId: string,
  movementId: string,
): Promise<{ message?: string }> {
  await requireModule(slug, manifest.key);

  const supabase = await createClient();
  const { error } = await supabase.rpc("void_credit_movement", { p_movement_id: movementId });
  if (error) return { message: describeError(error) };

  backToAccount(slug, customerId);
}

function backToAccount(slug: string, customerId: string): never {
  revalidatePath(`/${slug}/fiado`, "layout");
  redirect(`/${slug}/fiado/${customerId}`);
}

function describeError(error: PostgrestError) {
  const known = MESSAGE_BY_CODE[error.code];
  if (known) return known;
  console.error("Falló una operación de Fiado", { code: error.code, message: error.message });
  return TRY_AGAIN;
}
