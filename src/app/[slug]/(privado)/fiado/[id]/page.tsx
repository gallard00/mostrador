import { notFound } from "next/navigation";

import { CreditForm } from "@/app/[slug]/(privado)/fiado/_components/credit-form";
import { MovementsList } from "@/app/[slug]/(privado)/fiado/_components/movements-list";
import { PaymentForm } from "@/app/[slug]/(privado)/fiado/_components/payment-form";
import { addCredit, registerPayment } from "@/app/[slug]/(privado)/fiado/actions";
import { describeBalance } from "@/app/[slug]/(privado)/fiado/balance";
import { manifest } from "@/app/[slug]/(privado)/fiado/manifest";
import { getAccount, LIST_LIMIT, listMovements } from "@/app/[slug]/(privado)/fiado/queries";
import { BackLink } from "@/components/back-link";
import { Collapsible } from "@/components/collapsible";
import { ResetOnVisit } from "@/components/reset-on-visit";
import { requireModule } from "@/lib/organizations/membership";

export default async function AccountPage({ params }: PageProps<"/[slug]/fiado/[id]">) {
  const { slug, id } = await params;
  const organization = await requireModule(slug, manifest.key);
  const account = await getAccount(organization.id, id);
  if (!account) notFound();
  const movements = await listMovements(account.id);

  return (
    <div className="mx-auto max-w-xl">
      <BackLink href={`/${slug}/fiado`}>Fiado</BackLink>
      <h1 className="mt-4 text-2xl font-semibold tracking-tight break-words">{account.name}</h1>
      <p className="mt-1 text-3xl font-semibold tracking-tight tabular-nums">
        {describeBalance(account.balance)}
      </p>
      {account.archived_at && (
        <p className="mt-1 text-sm text-muted-foreground">Ya no está en tu lista de clientes.</p>
      )}

      <ResetOnVisit>
        <div className="mt-6 grid gap-3">
          {account.balance > 0 && (
            <div className="rounded-lg border bg-card p-4">
              <PaymentForm
                action={registerPayment.bind(null, slug, account.id)}
                balance={account.balance}
              />
            </div>
          )}
          {!account.archived_at && (
            // Con otra key al anotar: así vuelve a quedar cerrado y vacío.
            <Collapsible key={movements[0]?.id} title="Anotar más fiado">
              <CreditForm action={addCredit.bind(null, slug)} customerId={account.id} />
            </Collapsible>
          )}
        </div>
      </ResetOnVisit>

      {movements.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 text-lg font-semibold">Movimientos</h2>
          <MovementsList basePath={`/${slug}/fiado/${account.id}`} movements={movements} />
          {movements.length === LIST_LIMIT && (
            <p className="mt-3 text-sm text-muted-foreground">
              Mostramos los últimos {LIST_LIMIT}. Lo que debe los cuenta todos.
            </p>
          )}
        </section>
      )}
    </div>
  );
}
