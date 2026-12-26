import { describeDifference } from "@/app/[slug]/(privado)/caja/difference";
import { PAYMENT_METHOD_LABEL } from "@/app/[slug]/(privado)/caja/payment-methods";
import type { CashSession, SessionTotals } from "@/app/[slug]/(privado)/caja/queries";
import { formatMoney } from "@/lib/money";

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
        <dl className="mt-4 grid gap-1.5 border-t pt-4">
          {totals.payments.map(({ method, amount }) => (
            <Row key={method} label={PAYMENT_METHOD_LABEL[method]} value={formatMoney(amount)} />
          ))}
        </dl>
      )}
      <dl className="mt-4 grid gap-1.5 border-t pt-4">
        <Row label="Efectivo al abrir" value={formatMoney(session.opening_amount)} />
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

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={strong ? "font-semibold tabular-nums" : "tabular-nums"}>{value}</dd>
    </div>
  );
}
