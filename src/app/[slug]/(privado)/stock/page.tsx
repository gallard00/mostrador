import Link from "next/link";

import { isLow, listLabel, lowFirst } from "@/app/[slug]/(privado)/stock/level";
import { manifest } from "@/app/[slug]/(privado)/stock/manifest";
import { listStock } from "@/app/[slug]/(privado)/stock/queries";
import { SearchableList } from "@/components/searchable-list";
import { Button } from "@/components/ui/button";
import { requireModule } from "@/lib/organizations/membership";
import { cn } from "@/lib/utils";

export default async function StockPage({ params }: PageProps<"/[slug]/stock">) {
  const { slug } = await params;
  const organization = await requireModule(slug, manifest.key);
  const products = await listStock(organization.id);
  const lowCount = products.filter(isLow).length;

  if (products.length === 0) {
    return (
      <>
        <h1 className="text-2xl font-semibold tracking-tight">{manifest.name}</h1>
        <p className="mt-2 mb-5 text-muted-foreground">
          Primero cargá tus productos. Después volvé acá para anotar cuánto hay de cada uno.
        </p>
        <Button asChild size="lg">
          <Link href={`/${slug}/productos/nuevo`}>Cargar un producto</Link>
        </Button>
      </>
    );
  }

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">{manifest.name}</h1>
      <p className="mt-1 mb-5 text-muted-foreground">
        {lowCount === 0
          ? "Tocá un producto para sumar lo que llegó o contar lo que hay."
          : lowCount === 1
            ? "Queda poco de 1 producto. Está primero en la lista."
            : `Queda poco de ${lowCount} productos. Están primero en la lista.`}
      </p>
      <SearchableList
        rows={lowFirst(products).map((product) => ({
          id: product.id,
          href: `/${slug}/stock/${product.id}`,
          title: product.name,
          aside: (
            <span
              className={cn(
                "shrink-0 tabular-nums",
                !product.level && "text-sm text-muted-foreground",
                product.level && "font-semibold",
                isLow(product) && "text-destructive",
              )}
            >
              {listLabel(product)}
            </span>
          ),
        }))}
        searchLabel="Buscar producto"
        placeholder="Buscar por nombre"
        emptyMessage="No hay productos que coincidan."
      />
    </>
  );
}
