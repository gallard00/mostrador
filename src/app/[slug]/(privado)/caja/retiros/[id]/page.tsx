import { notFound } from "next/navigation";

import { voidWithdrawal } from "@/app/[slug]/(privado)/caja/actions";
import { manifest } from "@/app/[slug]/(privado)/caja/manifest";
import { getWithdrawal } from "@/app/[slug]/(privado)/caja/queries";
import { BackLink } from "@/components/back-link";
import { ConfirmForm } from "@/components/confirm-form";
import { DetailRow } from "@/components/detail-row";
import { ResetOnVisit } from "@/components/reset-on-visit";
import { formatDateTime } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { requireModule } from "@/lib/organizations/membership";

export default async function WithdrawalPage({
  params,
}: PageProps<"/[slug]/caja/retiros/[id]">) {
  const { slug, id } = await params;
  const organization = await requireModule(slug, manifest.key);
  const withdrawal = await getWithdrawal(organization.id, id);
  if (!withdrawal) notFound();

  const { amount, description, created_at, voided_at, session_id } = withdrawal;
  const closedAt = withdrawal.cash_sessions.closed_at;
  const back = closedAt
    ? { href: `/${slug}/caja/cierres/${session_id}`, label: "Cierre de caja" }
    : { href: `/${slug}/caja`, label: "Caja" };
  // La misma regla que void_withdrawal() aplica en la base.
  const canVoid = organization.role === "admin" && !closedAt && !voided_at;

  return (
    <div className="mx-auto max-w-xl">
      <BackLink href={back.href}>{back.label}</BackLink>
      <h1 className="mt-4 text-3xl font-semibold tracking-tight tabular-nums">
        {formatMoney(amount)}
      </h1>
      <p className="mt-1 text-muted-foreground">{formatDateTime(created_at)}</p>
      {voided_at && (
        <p className="mt-3 font-medium text-destructive">
          Anulado el {formatDateTime(voided_at)}. No se descuenta de la caja.
        </p>
      )}
      <dl className="mt-6 divide-y rounded-lg border bg-card px-4">
        <DetailRow label="Qué fue" value="Retiro de efectivo" />
        <DetailRow label="Para qué" value={description} />
      </dl>
      {canVoid && (
        <div className="mt-8">
          <ResetOnVisit>
            <ConfirmForm
              action={voidWithdrawal.bind(null, slug, id)}
              label="Anular retiro"
              question="La plata vuelve a contar como efectivo de la caja. No se puede deshacer."
              confirmLabel="Sí, anular"
            />
          </ResetOnVisit>
        </div>
      )}
    </div>
  );
}
