import { notFound } from "next/navigation";

import { voidSale } from "@/app/[slug]/(privado)/caja/actions";
import { manifest } from "@/app/[slug]/(privado)/caja/manifest";
import { getSale } from "@/app/[slug]/(privado)/caja/queries";
import { BackLink } from "@/components/back-link";
import { ConfirmForm } from "@/components/confirm-form";
import { ResetOnVisit } from "@/components/reset-on-visit";
import { formatDateTime } from "@/lib/dates";
import { formatMoney, multiplyMoney } from "@/lib/money";
import { requireModule } from "@/lib/organizations/membership";
import { PAYMENT_METHOD_LABEL } from "@/lib/payments/methods";
import { formatQuantity } from "@/lib/products/quantity";

export default async function SalePage({ params }: PageProps<"/[slug]/caja/ventas/[id]">) {
  const { slug, id } = await params;
  const organization = await requireModule(slug, manifest.key);
  const sale = await getSale(organization.id, id);
  if (!sale) notFound();

  const closedAt = sale.cash_sessions.closed_at;
  const back = closedAt
    ? { href: `/${slug}/caja/cierres/${sale.session_id}`, label: "Cierre de caja" }
    : { href: `/${slug}/caja`, label: "Caja" };
  // La misma regla que void_sale() aplica en la base.
  const canVoid = organization.role === "admin" && !closedAt && !sale.voided_at;

  const consequences = [
    "Deja de sumar en la caja y queda marcada como anulada.",
    sale.sale_items.length > 0 &&
      organization.enabledModules.includes("stock") &&
      "Los productos vuelven al stock.",
    sale.payments.some(({ method }) => method === "fiado") &&
      "Lo que le fiaste se descuenta de lo que debe.",
    "No se puede deshacer.",
  ];

  return (
    <div className="mx-auto max-w-xl">
      <BackLink href={back.href}>{back.label}</BackLink>
      <h1 className="mt-4 text-3xl font-semibold tracking-tight tabular-nums">
        {formatMoney(sale.total)}
      </h1>
      <p className="mt-1 text-muted-foreground">
        {formatDateTime(sale.created_at)}
      </p>
      {sale.voided_at && (
        <p className="mt-3 font-medium text-destructive">
          Anulada el {formatDateTime(sale.voided_at)}. No suma en la caja.
        </p>
      )}
      {sale.sale_items.length > 0 && (
        <dl aria-label="Productos" className="mt-6 divide-y rounded-lg border bg-card px-4">
          {sale.sale_items.map(({ product_id, name, unit, unit_price, quantity }) => (
            <Row
              key={product_id}
              label={`${formatQuantity(quantity, unit)} ${name}`}
              value={formatMoney(multiplyMoney(unit_price, quantity))}
            />
          ))}
        </dl>
      )}
      <dl className="mt-6 divide-y rounded-lg border bg-card px-4">
        {sale.payments.map(({ method, amount }) => (
          <Row key={method} label={PAYMENT_METHOD_LABEL[method]} value={formatMoney(amount)} />
        ))}
        {sale.customers && <Row label="Cliente" value={sale.customers.name} />}
        {sale.description && <Row label="Detalle" value={sale.description} />}
      </dl>
      {canVoid && (
        <div className="mt-8">
          <ResetOnVisit>
            <ConfirmForm
              action={voidSale.bind(null, slug, sale.id)}
              label="Anular venta"
              question={consequences.filter(Boolean).join(" ")}
              confirmLabel="Sí, anular"
            />
          </ResetOnVisit>
        </div>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 py-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-right break-words">{value}</dd>
    </div>
  );
}
