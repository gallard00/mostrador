import Link from "next/link";

import { CreditForm } from "@/app/[slug]/(privado)/fiado/_components/credit-form";
import { addCredit } from "@/app/[slug]/(privado)/fiado/actions";
import { manifest } from "@/app/[slug]/(privado)/fiado/manifest";
import { BackLink } from "@/components/back-link";
import { ResetOnVisit } from "@/components/reset-on-visit";
import { Button } from "@/components/ui/button";
import { listCustomers } from "@/lib/customers/queries";
import { requireModule } from "@/lib/organizations/membership";

export default async function NewCreditPage({ params }: PageProps<"/[slug]/fiado/nuevo">) {
  const { slug } = await params;
  const organization = await requireModule(slug, manifest.key);
  const customers = await listCustomers(organization.id);

  return (
    <div className="mx-auto max-w-xl">
      <BackLink href={`/${slug}/fiado`}>Fiado</BackLink>
      <h1 className="mt-4 mb-6 text-2xl font-semibold tracking-tight">Anotar fiado</h1>
      {customers.length === 0 ? (
        <>
          <p className="mb-5 text-muted-foreground">
            Primero cargá a la persona. Con el nombre alcanza.
          </p>
          <Button asChild size="lg">
            <Link href={`/${slug}/clientes/nuevo`}>Cargar un cliente</Link>
          </Button>
        </>
      ) : (
        <>
          {organization.enabledModules.includes("caja") && (
            <p className="mb-5 text-muted-foreground">
              Si es una venta de ahora, hacela en Caja y elegí Fiado: se anota sola.
            </p>
          )}
          <ResetOnVisit>
            <CreditForm action={addCredit.bind(null, slug)} customers={customers} />
          </ResetOnVisit>
        </>
      )}
    </div>
  );
}
