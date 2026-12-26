"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { manifest } from "@/app/[slug]/(privado)/productos/manifest";
import { parseProduct, type ProductErrors } from "@/app/[slug]/(privado)/productos/schema";
import { requireModule } from "@/lib/organizations/membership";
import { createClient } from "@/lib/supabase/server";

export type ProductState = {
  errors?: ProductErrors;
  message?: string;
  created?: { id: string; name: string };
};

const TRY_AGAIN = "No pudimos guardar el cambio. Probá de nuevo en un momento.";

/** No vuelve a la lista: al empezar se cargan muchos productos seguidos. */
export async function createProduct(
  slug: string,
  _previous: ProductState,
  formData: FormData,
): Promise<ProductState> {
  const organization = await requireModule(slug, manifest.key);
  const { data, errors } = parseProduct(formData);
  if (errors) return { errors };

  const supabase = await createClient();
  const { data: created, error } = await supabase
    .from("products")
    .insert({ ...data, organization_id: organization.id })
    .select("id, name")
    .single();
  if (error) {
    console.error("No se pudo crear el producto", { code: error.code });
    return { message: TRY_AGAIN };
  }

  revalidateProducts(slug);
  return { created };
}

export async function updateProduct(
  slug: string,
  productId: string,
  _previous: ProductState,
  formData: FormData,
): Promise<ProductState> {
  const organization = await requireModule(slug, manifest.key);
  const { data, errors } = parseProduct(formData);
  if (errors) return { errors };

  const supabase = await createClient();
  const { error } = await supabase
    .from("products")
    .update(data)
    .eq("organization_id", organization.id)
    .eq("id", productId);
  if (error) {
    console.error("No se pudo editar el producto", { code: error.code });
    return { message: TRY_AGAIN };
  }

  revalidateProducts(slug);
  redirect(`/${slug}/productos`);
}

/** Lo saca de la lista sin borrarlo, porque puede estar en ventas viejas. */
export async function archiveProduct(slug: string, productId: string): Promise<ProductState> {
  const organization = await requireModule(slug, manifest.key);

  const supabase = await createClient();
  const { error } = await supabase
    .from("products")
    .update({ archived_at: new Date().toISOString() })
    .eq("organization_id", organization.id)
    .eq("id", productId);
  if (error) {
    console.error("No se pudo eliminar el producto", { code: error.code });
    return { message: TRY_AGAIN };
  }

  revalidateProducts(slug);
  redirect(`/${slug}/productos`);
}

/** Todo el negocio y no solo esta pantalla: los productos también se ven en Caja y en Stock. */
function revalidateProducts(slug: string) {
  revalidatePath(`/${slug}`, "layout");
}
