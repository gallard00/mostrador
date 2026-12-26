"use server";

import type { PostgrestError } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";

import { manifest } from "@/app/[slug]/(privado)/stock/manifest";
import {
  parseArrival,
  parseCount,
  parseMinimum,
  type QuantityErrors,
} from "@/app/[slug]/(privado)/stock/schema";
import { requireModule } from "@/lib/organizations/membership";
import { createClient } from "@/lib/supabase/server";

export type StockState = {
  errors?: QuantityErrors;
  message?: string;
  /** Cuándo se guardó: distinto cada vez, para vaciar el campo. */
  savedAt?: number;
};

const TRY_AGAIN = "No pudimos guardar el cambio. Probá de nuevo en un momento.";

export async function addStock(
  slug: string,
  productId: string,
  _previous: StockState,
  formData: FormData,
): Promise<StockState> {
  await requireModule(slug, manifest.key);
  const { data, errors } = parseArrival(formData);
  if (errors) return { errors };

  const supabase = await createClient();
  const { error } = await supabase.rpc("add_stock", {
    p_product_id: productId,
    p_quantity: data.quantity,
  });
  return finish(slug, error);
}

export async function countStock(
  slug: string,
  productId: string,
  _previous: StockState,
  formData: FormData,
): Promise<StockState> {
  await requireModule(slug, manifest.key);
  const { data, errors } = parseCount(formData);
  if (errors) return { errors };

  const supabase = await createClient();
  const { error } = await supabase.rpc("count_stock", {
    p_product_id: productId,
    p_quantity: data.quantity,
  });
  return finish(slug, error);
}

export async function setMinimum(
  slug: string,
  productId: string,
  _previous: StockState,
  formData: FormData,
): Promise<StockState> {
  const organization = await requireModule(slug, manifest.key);
  const { data, errors } = parseMinimum(formData);
  if (errors) return { errors };

  const supabase = await createClient();
  const { error } = await supabase
    .from("stock_levels")
    .update({ min_quantity: data.quantity })
    .eq("organization_id", organization.id)
    .eq("product_id", productId);
  return finish(slug, error);
}

function finish(slug: string, error: PostgrestError | null): StockState {
  if (error) {
    console.error("No se pudo cambiar el stock", { code: error.code, message: error.message });
    return { message: TRY_AGAIN };
  }
  revalidatePath(`/${slug}/stock`, "layout");
  return { savedAt: Date.now() };
}
