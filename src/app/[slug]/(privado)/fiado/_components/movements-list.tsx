import { ChevronRight } from "lucide-react";
import Link from "next/link";

import type { Movement } from "@/app/[slug]/(privado)/fiado/queries";
import { REASON_LABEL } from "@/app/[slug]/(privado)/fiado/reasons";
import { formatDateTime } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { PAYMENT_METHOD_LABEL } from "@/lib/payments/methods";
import { describeItems } from "@/lib/products/quantity";
import { cn } from "@/lib/utils";

type MovementsListProps = { basePath: string; movements: readonly Movement[] };

/** La libreta de un cliente: lo que se llevó suma y lo que pagó resta. */
export function MovementsList({ basePath, movements }: MovementsListProps) {
  return (
    <ul className="divide-y overflow-hidden rounded-lg border bg-card">
      {movements.map((movement) => (
        <li key={movement.id}>
          <Link
            href={`${basePath}/movimientos/${movement.id}`}
            className="flex min-h-14 items-center gap-3 px-4 py-2.5 transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
          >
            <div className="min-w-0 flex-1">
              <p className="font-medium">
                {REASON_LABEL[movement.reason]}
                {movement.voided_at && (
                  <span className="ml-2 text-sm font-normal text-destructive">Anulado</span>
                )}
              </p>
              <p className="truncate text-sm text-muted-foreground">{describe(movement)}</p>
            </div>
            <p
              className={cn(
                "shrink-0 font-medium tabular-nums",
                movement.amount < 0 && "text-primary",
                movement.voided_at && "text-muted-foreground line-through",
              )}
            >
              {movement.amount > 0 && "+"}
              {formatMoney(movement.amount)}
            </p>
            <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** "sáb 26/12 a las 18:45 · 2 Leche, 0,25 kg Queso" */
function describe({ created_at, method, description, sales }: Movement) {
  return [
    formatDateTime(created_at),
    method && PAYMENT_METHOD_LABEL[method],
    sales && describeItems(sales.sale_items),
    description ?? sales?.description,
  ]
    .filter(Boolean)
    .join(" · ");
}
