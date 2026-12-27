import { notFound } from "next/navigation";

import { SalesSection } from "@/app/[slug]/(privado)/caja/_components/sales-section";
import { SessionSummary } from "@/app/[slug]/(privado)/caja/_components/session-summary";
import { WithdrawalsSection } from "@/app/[slug]/(privado)/caja/_components/withdrawals-section";
import { manifest } from "@/app/[slug]/(privado)/caja/manifest";
import { getSession, getSessionTotals } from "@/app/[slug]/(privado)/caja/queries";
import { BackLink } from "@/components/back-link";
import { formatDateTime } from "@/lib/dates";
import { requireModule } from "@/lib/organizations/membership";

export default async function PastSessionPage({
  params,
}: PageProps<"/[slug]/caja/cierres/[id]">) {
  const { slug, id } = await params;
  const organization = await requireModule(slug, manifest.key);
  const session = await getSession(organization.id, id);
  if (!session?.closed_at) notFound();
  const totals = await getSessionTotals(session.id);

  return (
    <div className="mx-auto max-w-xl">
      <BackLink href={`/${slug}/caja/cierres`}>Cierres</BackLink>
      <h1 className="mt-4 text-2xl font-semibold tracking-tight">Cierre de caja</h1>
      <p className="mt-1 mb-6 text-sm text-muted-foreground">
        Del {formatDateTime(session.opened_at)} al {formatDateTime(session.closed_at)}
      </p>
      <SessionSummary session={session} totals={totals} />
      <div className="mt-8 grid grid-cols-1 gap-8">
        <WithdrawalsSection basePath={`/${slug}/caja`} sessionId={session.id} />
        <section>
          <h2 className="mb-3 text-lg font-semibold">Ventas</h2>
          <SalesSection basePath={`/${slug}/caja`} sessionId={session.id} />
        </section>
      </div>
    </div>
  );
}
