import { ChevronRight } from "lucide-react";
import Link from "next/link";

import { PAYMENT_METHOD_LABEL } from "@/app/[slug]/(privado)/caja/payment-methods";
import type { SaleListItem } from "@/app/[slug]/(privado)/caja/queries";
import { formatTime } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { formatQuantity } from "@/lib/products/quantity";
import { cn } from "@/lib/utils";

type SalesListProps = { basePath: string; sales: readonly SaleListItem[] };

export function SalesList({ basePath, sales }: SalesListProps) {
  return (
    <ul className="divide-y overflow-hidden rounded-lg border bg-card">
      {sales.map((sale) => (
        <li key={sale.id}>
          <Link
            href={`${basePath}/ventas/${sale.id}`}
            className="flex min-h-14 items-center gap-3 px-4 py-2.5 transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
          >
            <div className="min-w-0 flex-1">
              <p
                className={cn(
                  "font-medium tabular-nums",
                  sale.voided_at && "text-muted-foreground line-through",
                )}
              >
                {formatMoney(sale.total)}
              </p>
              <p className="truncate text-sm text-muted-foreground">{describeSale(sale)}</p>
            </div>
            {sale.voided_at && <span className="shrink-0 text-sm text-destructive">Anulada</span>}
            <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** "18:45 · Efectivo y QR · Marta · 2 Leche, 0,25 kg Queso" */
function describeSale(sale: SaleListItem) {
  const { created_at, payments, customers, description, sale_items } = sale;
  const methods = payments.map(({ method }) => PAYMENT_METHOD_LABEL[method]).join(" y ");
  const items = sale_items
    .map(({ name, unit, quantity }) => `${formatQuantity(quantity, unit)} ${name}`)
    .join(", ");
  return [formatTime(created_at), methods, customers?.name, items, description]
    .filter(Boolean)
    .join(" · ");
}
