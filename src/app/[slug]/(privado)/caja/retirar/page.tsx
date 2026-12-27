import { redirect } from "next/navigation";

import { WithdrawalForm } from "@/app/[slug]/(privado)/caja/_components/withdrawal-form";
import { registerWithdrawal } from "@/app/[slug]/(privado)/caja/actions";
import { manifest } from "@/app/[slug]/(privado)/caja/manifest";
import { getOpenSession, getSessionTotals } from "@/app/[slug]/(privado)/caja/queries";
import { BackLink } from "@/components/back-link";
import { ResetOnVisit } from "@/components/reset-on-visit";
import { formatMoney } from "@/lib/money";
import { requireModule } from "@/lib/organizations/membership";

export default async function WithdrawPage({ params }: PageProps<"/[slug]/caja/retirar">) {
  const { slug } = await params;
  const organization = await requireModule(slug, manifest.key);
  const session = await getOpenSession(organization.id);
  if (!session) redirect(`/${slug}/caja`);
  const totals = await getSessionTotals(session.id);

  return (
    <div className="mx-auto max-w-xl">
      <BackLink href={`/${slug}/caja`}>Caja</BackLink>
      <h1 className="mt-4 text-2xl font-semibold tracking-tight">Retirar efectivo</h1>
      <p className="mt-2 mb-6 text-muted-foreground">
        Anotá la plata que sacás de la caja, así el cierre no da faltante. Tiene que haber{" "}
        {formatMoney(totals.expected_amount)}.
      </p>
      <ResetOnVisit>
        <WithdrawalForm action={registerWithdrawal.bind(null, slug)} />
      </ResetOnVisit>
    </div>
  );
}
