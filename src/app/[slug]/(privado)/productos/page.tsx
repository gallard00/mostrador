import { Plus } from "lucide-react";
import Link from "next/link";

import { manifest } from "@/app/[slug]/(privado)/productos/manifest";
import { SearchableList } from "@/components/searchable-list";
import { Button } from "@/components/ui/button";
import { requireModule } from "@/lib/organizations/membership";
import { formatPrice } from "@/lib/products/quantity";
import { listProducts } from "@/lib/products/queries";

export default async function ProductosPage({ params }: PageProps<"/[slug]/productos">) {
  const { slug } = await params;
  const organization = await requireModule(slug, manifest.key);
  const products = await listProducts(organization.id);
  const basePath = `/${slug}/productos`;

  return (
    <>
      <div className="mb-5 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">{manifest.name}</h1>
        <Button asChild>
          <Link href={`${basePath}/nuevo`}>
            <Plus />
            Nuevo producto
          </Link>
        </Button>
      </div>
      {products.length === 0 ? (
        <p className="text-muted-foreground">
          Todavía no cargaste productos. Empezá por los que más vendés.
        </p>
      ) : (
        <SearchableList
          rows={products.map(({ id, name, unit, price }) => ({
            id,
            href: `${basePath}/${id}`,
            title: name,
            detail: formatPrice(price, unit),
          }))}
          searchLabel="Buscar producto"
          placeholder="Buscar por nombre"
          emptyMessage="No hay productos que coincidan."
        />
      )}
    </>
  );
}
