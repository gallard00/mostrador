import { notFound } from "next/navigation";

import { ProductForm } from "@/app/[slug]/(privado)/productos/_components/product-form";
import { archiveProduct, updateProduct } from "@/app/[slug]/(privado)/productos/actions";
import { manifest } from "@/app/[slug]/(privado)/productos/manifest";
import { getProduct } from "@/app/[slug]/(privado)/productos/queries";
import { BackLink } from "@/components/back-link";
import { ConfirmForm } from "@/components/confirm-form";
import { ResetOnVisit } from "@/components/reset-on-visit";
import { requireModule } from "@/lib/organizations/membership";

export default async function ProductPage({ params }: PageProps<"/[slug]/productos/[id]">) {
  const { slug, id } = await params;
  const organization = await requireModule(slug, manifest.key);
  const product = await getProduct(organization.id, id);
  if (!product) notFound();

  return (
    <div className="mx-auto max-w-xl">
      <BackLink href={`/${slug}/productos`}>Productos</BackLink>
      <h1 className="mt-4 mb-6 text-2xl font-semibold tracking-tight break-words">
        {product.name}
      </h1>
      <ResetOnVisit>
        <ProductForm action={updateProduct.bind(null, slug, product.id)} product={product} />
        <div className="mt-10">
          <ConfirmForm
            action={archiveProduct.bind(null, slug, product.id)}
            label="Eliminar producto"
            question="Se va de la lista y no se puede vender más. Las ventas que ya hiciste no cambian."
            confirmLabel="Sí, eliminar"
          />
        </div>
      </ResetOnVisit>
    </div>
  );
}
