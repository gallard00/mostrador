import { ProductForm } from "@/app/[slug]/(privado)/productos/_components/product-form";
import { createProduct } from "@/app/[slug]/(privado)/productos/actions";
import { manifest } from "@/app/[slug]/(privado)/productos/manifest";
import { BackLink } from "@/components/back-link";
import { ResetOnVisit } from "@/components/reset-on-visit";
import { requireModule } from "@/lib/organizations/membership";

export default async function NewProductPage({ params }: PageProps<"/[slug]/productos/nuevo">) {
  const { slug } = await params;
  await requireModule(slug, manifest.key);

  return (
    <div className="mx-auto max-w-xl">
      <BackLink href={`/${slug}/productos`}>Productos</BackLink>
      <h1 className="mt-4 mb-6 text-2xl font-semibold tracking-tight">Nuevo producto</h1>
      <ResetOnVisit>
        <ProductForm action={createProduct.bind(null, slug)} />
      </ResetOnVisit>
    </div>
  );
}
