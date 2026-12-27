import { ChevronRight } from "lucide-react";
import Link from "next/link";

import { listWithdrawals } from "@/app/[slug]/(privado)/caja/queries";
import { formatTime } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

type WithdrawalsSectionProps = { basePath: string; sessionId: string };

/** Los retiros de una caja. Si no hubo, no ocupa lugar. */
export async function WithdrawalsSection({ basePath, sessionId }: WithdrawalsSectionProps) {
  const withdrawals = await listWithdrawals(sessionId);
  if (withdrawals.length === 0) return null;

  return (
    <section>
      <h2 className="mb-3 text-lg font-semibold">Retiros</h2>
      <ul className="divide-y overflow-hidden rounded-lg border bg-card">
        {withdrawals.map(({ id, amount, description, created_at, voided_at }) => (
          <li key={id}>
            <Link
              href={`${basePath}/retiros/${id}`}
              className="flex min-h-14 items-center gap-3 px-4 py-2.5 transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
            >
              <div className="min-w-0 flex-1">
                <p
                  className={cn(
                    "font-medium tabular-nums",
                    voided_at && "text-muted-foreground line-through",
                  )}
                >
                  {formatMoney(amount)}
                </p>
                <p className="truncate text-sm text-muted-foreground">
                  {formatTime(created_at)} · {description}
                </p>
              </div>
              {voided_at && <span className="shrink-0 text-sm text-destructive">Anulado</span>}
              <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
