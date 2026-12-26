import { redirect } from "next/navigation";

import { SalesSection } from "@/app/[slug]/(privado)/caja/_components/sales-section";
import { SessionSummary } from "@/app/[slug]/(privado)/caja/_components/session-summary";
import { manifest } from "@/app/[slug]/(privado)/caja/manifest";
import { getOpenSession, getSessionTotals } from "@/app/[slug]/(privado)/caja/queries";
import { BackLink } from "@/components/back-link";
import { requireModule } from "@/lib/organizations/membership";

/** Todas las ventas de la caja abierta. Las de una caja cerrada están en su cierre. */
export default async function SalesPage({ params }: PageProps<"/[slug]/caja/ventas">) {
  const { slug } = await params;
  const organization = await requireModule(slug, manifest.key);
  const session = await getOpenSession(organization.id);
  if (!session) redirect(`/${slug}/caja`);
  const totals = await getSessionTotals(session.id);

  return (
    <div className="mx-auto max-w-xl">
      <BackLink href={`/${slug}/caja`}>Caja</BackLink>
      <h1 className="mt-4 mb-6 text-2xl font-semibold tracking-tight">Ventas de esta caja</h1>
      <SessionSummary session={session} totals={totals} />
      <div className="mt-6">
        <SalesSection basePath={`/${slug}/caja`} sessionId={session.id} />
      </div>
    </div>
  );
}
