import Link from "next/link";
import { notFound } from "next/navigation";

import { voidMovement } from "@/app/[slug]/(privado)/fiado/actions";
import { manifest } from "@/app/[slug]/(privado)/fiado/manifest";
import { getAccount, getMovement } from "@/app/[slug]/(privado)/fiado/queries";
import { REASON_LABEL } from "@/app/[slug]/(privado)/fiado/reasons";
import { BackLink } from "@/components/back-link";
import { ConfirmForm } from "@/components/confirm-form";
import { ResetOnVisit } from "@/components/reset-on-visit";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { requireModule } from "@/lib/organizations/membership";
import { PAYMENT_METHOD_LABEL } from "@/lib/payments/methods";
import { describeItems } from "@/lib/products/quantity";

export default async function MovementPage({
  params,
}: PageProps<"/[slug]/fiado/[id]/movimientos/[movementId]">) {
  const { slug, id, movementId } = await params;
  const organization = await requireModule(slug, manifest.key);
  const account = await getAccount(organization.id, id);
  if (!account) notFound();
  const movement = await getMovement(account.id, movementId);
  if (!movement) notFound();

  const { reason, amount, method, created_at, voided_at, sale_id, sales } = movement;
  const items = sales && describeItems(sales.sale_items);
  const description = movement.description ?? sales?.description;
  // La misma regla que void_credit_movement() aplica en la base.
  const canVoid =
    organization.role === "admin" &&
    reason !== "venta" &&
    !voided_at &&
    !movement.cash_sessions?.closed_at;

  return (
    <div className="mx-auto max-w-xl">
      <BackLink href={`/${slug}/fiado/${account.id}`}>{account.name}</BackLink>
      <h1 className="mt-4 text-3xl font-semibold tracking-tight tabular-nums">
        {formatMoney(Math.abs(amount))}
      </h1>
      <p className="mt-1 text-muted-foreground">{formatDateTime(created_at)}</p>
      {voided_at && (
        <p className="mt-3 font-medium text-destructive">
          Anulado el {formatDateTime(voided_at)}. No cuenta en lo que debe.
        </p>
      )}
      <dl className="mt-6 divide-y rounded-lg border bg-card px-4">
        <Row label="Qué fue" value={REASON_LABEL[reason]} />
        {method && <Row label="Cómo pagó" value={PAYMENT_METHOD_LABEL[method]} />}
        {items && <Row label="Productos" value={items} />}
        {description && <Row label="Detalle" value={description} />}
      </dl>
      {sale_id && organization.enabledModules.includes("caja") && (
        <Button asChild variant="outline" size="lg" className="mt-6 w-full">
          <Link href={`/${slug}/caja/ventas/${sale_id}`}>Ver la venta</Link>
        </Button>
      )}
      {canVoid && (
        <div className="mt-8">
          <ResetOnVisit>
            <ConfirmForm
              action={voidMovement.bind(null, slug, account.id, movementId)}
              label={reason === "pago" ? "Anular pago" : "Anular lo anotado"}
              question={
                reason === "pago"
                  ? "Vuelve a deber esa plata y el pago deja de contar. No se puede deshacer."
                  : "Se descuenta de lo que debe. No se puede deshacer."
              }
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
