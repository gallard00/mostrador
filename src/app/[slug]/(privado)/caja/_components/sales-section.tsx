import { SalesList } from "@/app/[slug]/(privado)/caja/_components/sales-list";
import { LIST_LIMIT, listSales } from "@/app/[slug]/(privado)/caja/queries";

type SalesSectionProps = { basePath: string; sessionId: string };

/** Las ventas de una caja, o el aviso de que no hubo. */
export async function SalesSection({ basePath, sessionId }: SalesSectionProps) {
  const sales = await listSales(sessionId);
  if (sales.length === 0) return <p className="text-muted-foreground">No hubo ventas.</p>;

  return (
    <>
      <SalesList basePath={basePath} sales={sales} />
      {sales.length === LIST_LIMIT && (
        <p className="mt-3 text-sm text-muted-foreground">
          Mostramos las últimas {LIST_LIMIT}. El total de arriba las cuenta todas.
        </p>
      )}
    </>
  );
}
