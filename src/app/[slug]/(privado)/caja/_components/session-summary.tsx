import { describeDifference } from "@/app/[slug]/(privado)/caja/difference";
import type { CashSession, SessionTotals } from "@/app/[slug]/(privado)/caja/queries";
import { formatMoney } from "@/lib/money";
import { PAYMENT_METHOD_LABEL } from "@/lib/payments/methods";

type SessionSummaryProps = { session: CashSession; totals: SessionTotals };

/** Cuánto se vendió, cómo se cobró y cuánto efectivo tiene que haber. */
export function SessionSummary({ session, totals }: SessionSummaryProps) {
  return (
    <section aria-label="Resumen" className="rounded-lg border bg-card p-4">
      <p className="text-sm text-muted-foreground">Vendido</p>
      <p className="text-3xl font-semibold tracking-tight tabular-nums">
        {formatMoney(totals.sales_total)}
      </p>
      <p className="text-sm text-muted-foreground">
        {totals.sales_count === 1 ? "1 venta" : `${totals.sales_count} ventas`}
      </p>
      {totals.payments.length > 0 && (
        <div className="mt-4 border-t pt-4">
          <MethodAmounts amounts={totals.payments} />
        </div>
      )}
      {totals.creditPayments.length > 0 && (
        <div className="mt-4 border-t pt-4">
          <p className="mb-1.5 font-medium">Te pagaron de lo fiado</p>
          <MethodAmounts amounts={totals.creditPayments} />
        </div>
      )}
      <dl className="mt-4 grid gap-1.5 border-t pt-4">
        <Row label="Efectivo al abrir" value={formatMoney(session.opening_amount)} />
        {totals.withdrawn > 0 && (
          <Row label="Retiros" value={formatMoney(-totals.withdrawn)} />
        )}
        <Row
          label={session.closed_at ? "Tenía que haber" : "Tiene que haber en la caja"}
          value={formatMoney(totals.expected_amount)}
          strong
        />
        {session.counted_amount !== null && session.difference !== null && (
          <>
            <Row label="Contaste" value={formatMoney(session.counted_amount)} />
            <Row label="Diferencia" value={describeDifference(session.difference)} strong />
          </>
        )}
      </dl>
    </section>
  );
}

function MethodAmounts({ amounts }: { amounts: SessionTotals["payments"] }) {
  return (
    <dl className="grid gap-1.5">
      {amounts.map(({ method, amount }) => (
        <Row key={method} label={PAYMENT_METHOD_LABEL[method]} value={formatMoney(amount)} />
      ))}
    </dl>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={strong ? "font-semibold tabular-nums" : "tabular-nums"}>{value}</dd>
    </div>
  );
}
