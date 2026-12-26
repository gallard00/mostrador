import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { QuantityForm } from "@/app/[slug]/(privado)/stock/_components/quantity-form";
import { addStock, countStock, setMinimum } from "@/app/[slug]/(privado)/stock/actions";
import { isLow, REASON_LABEL, type StockProduct } from "@/app/[slug]/(privado)/stock/level";
import { manifest } from "@/app/[slug]/(privado)/stock/manifest";
import { getStock, listMovements } from "@/app/[slug]/(privado)/stock/queries";
import { BackLink } from "@/components/back-link";
import { ResetOnVisit } from "@/components/reset-on-visit";
import { formatDateTime } from "@/lib/dates";
import { requireModule } from "@/lib/organizations/membership";
import { formatQuantity } from "@/lib/products/quantity";
import { cn } from "@/lib/utils";

export default async function ProductStockPage({ params }: PageProps<"/[slug]/stock/[id]">) {
  const { slug, id } = await params;
  const organization = await requireModule(slug, manifest.key);
  const product = await getStock(organization.id, id);
  if (!product) notFound();

  return (
    <div className="mx-auto max-w-xl">
      <BackLink href={`/${slug}/stock`}>Stock</BackLink>
      <h1 className="mt-4 text-2xl font-semibold tracking-tight break-words">{product.name}</h1>
      <ResetOnVisit>
        {product.level ? (
          <CountedProduct slug={slug} product={product} level={product.level} />
        ) : (
          <>
            <p className="mt-2 mb-6 text-muted-foreground">
              Contá cuánto hay para empezar. Desde ahí, cada venta lo descuenta.
            </p>
            <QuantityForm
              kind="count"
              action={countStock.bind(null, slug, product.id)}
              unit={product.unit}
            />
          </>
        )}
      </ResetOnVisit>
    </div>
  );
}

type CountedProductProps = {
  slug: string;
  product: StockProduct;
  level: NonNullable<StockProduct["level"]>;
};

async function CountedProduct({ slug, product, level }: CountedProductProps) {
  const { id, unit } = product;
  const movements = await listMovements(id);

  return (
    <>
      <p className="mt-3 text-sm text-muted-foreground">Hay</p>
      <p
        className={cn(
          "text-3xl font-semibold tracking-tight tabular-nums",
          isLow(product) && "text-destructive",
        )}
      >
        {formatQuantity(level.quantity, unit)}
      </p>
      {level.quantity < 0 && (
        <p className="mt-1 text-sm text-muted-foreground">
          Se vendió más de lo que estaba anotado. Contá de nuevo para corregirlo.
        </p>
      )}

      <div className="mt-6 grid gap-3">
        <div className="rounded-lg border bg-card p-4">
          <QuantityForm kind="arrival" action={addStock.bind(null, slug, id)} unit={unit} />
        </div>
        <Collapsible title="Contar de nuevo" open={level.quantity < 0}>
          <QuantityForm kind="count" action={countStock.bind(null, slug, id)} unit={unit} />
        </Collapsible>
        <Collapsible title="Aviso de poco stock">
          <QuantityForm
            kind="minimum"
            action={setMinimum.bind(null, slug, id)}
            unit={unit}
            defaultValue={level.min_quantity?.toString().replace(".", ",")}
          />
        </Collapsible>
      </div>

      {movements.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 text-lg font-semibold">Últimos cambios</h2>
          <ul className="divide-y rounded-lg border bg-card px-4">
            {movements.map(({ id, reason, quantity, created_at }) => (
              <li key={id} className="flex items-center justify-between gap-4 py-2.5">
                <div>
                  <p>{REASON_LABEL[reason]}</p>
                  <p className="text-sm text-muted-foreground">{formatDateTime(created_at)}</p>
                </div>
                <p className="font-medium tabular-nums">
                  {quantity > 0 && "+"}
                  {formatQuantity(quantity, unit)}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

type CollapsibleProps = { title: string; open?: boolean; children: ReactNode };

function Collapsible({ title, open, children }: CollapsibleProps) {
  return (
    <details open={open} className="rounded-lg border bg-card">
      <summary className="cursor-pointer rounded-lg p-4 font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
        {title}
      </summary>
      <div className="px-4 pb-4">{children}</div>
    </details>
  );
}
