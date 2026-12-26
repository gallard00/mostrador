import { redirect } from "next/navigation";

import { CashCountForm } from "@/app/[slug]/(privado)/caja/_components/cash-count-form";
import { SessionSummary } from "@/app/[slug]/(privado)/caja/_components/session-summary";
import { closeSession } from "@/app/[slug]/(privado)/caja/actions";
import { manifest } from "@/app/[slug]/(privado)/caja/manifest";
import { getOpenSession, getSessionTotals } from "@/app/[slug]/(privado)/caja/queries";
import { BackLink } from "@/components/back-link";
import { ResetOnVisit } from "@/components/reset-on-visit";
import { requireModule } from "@/lib/organizations/membership";

export default async function CloseSessionPage({ params }: PageProps<"/[slug]/caja/cerrar">) {
  const { slug } = await params;
  const organization = await requireModule(slug, manifest.key);
  const session = await getOpenSession(organization.id);
  if (!session) redirect(`/${slug}/caja`);
  const totals = await getSessionTotals(session.id);

  return (
    <div className="mx-auto max-w-xl">
      <BackLink href={`/${slug}/caja`}>Caja</BackLink>
      <h1 className="mt-4 mb-6 text-2xl font-semibold tracking-tight">Cerrar caja</h1>
      <SessionSummary session={session} totals={totals} />
      <p className="mt-6 mb-4 text-muted-foreground">
        Contá solo los billetes y las monedas. Una vez cerrada no se puede volver a abrir.
      </p>
      <ResetOnVisit>
        <CashCountForm
          action={closeSession.bind(null, slug, session.id)}
          label="Efectivo que contaste"
          submitLabel="Cerrar caja"
          expected={totals.expected_amount}
        />
      </ResetOnVisit>
    </div>
  );
}
