import { Phone } from "lucide-react";
import { notFound } from "next/navigation";

import { CustomerForm } from "@/app/[slug]/(privado)/clientes/_components/customer-form";
import { archiveCustomer, updateCustomer } from "@/app/[slug]/(privado)/clientes/actions";
import { manifest } from "@/app/[slug]/(privado)/clientes/manifest";
import { getCustomer } from "@/app/[slug]/(privado)/clientes/queries";
import { BackLink } from "@/components/back-link";
import { ConfirmForm } from "@/components/confirm-form";
import { ResetOnVisit } from "@/components/reset-on-visit";
import { Button } from "@/components/ui/button";
import { requireModule } from "@/lib/organizations/membership";

export default async function CustomerPage({ params }: PageProps<"/[slug]/clientes/[id]">) {
  const { slug, id } = await params;
  const organization = await requireModule(slug, manifest.key);
  const customer = await getCustomer(organization.id, id);
  if (!customer) notFound();

  return (
    <div className="mx-auto max-w-xl">
      <BackLink href={`/${slug}/clientes`}>Clientes</BackLink>
      <h1 className="mt-4 mb-6 text-2xl font-semibold tracking-tight break-words">
        {customer.name}
      </h1>
      {customer.phone && (
        <Button asChild variant="outline" size="lg" className="mb-6 w-full">
          <a href={`tel:${customer.phone.replace(/[^\d+]/g, "")}`}>
            <Phone />
            Llamar
          </a>
        </Button>
      )}
      <ResetOnVisit>
        <CustomerForm
          action={updateCustomer.bind(null, slug, customer.id)}
          customer={customer}
        />
        <div className="mt-10">
          <ConfirmForm
            action={archiveCustomer.bind(null, slug, customer.id)}
            label="Eliminar cliente"
            question="Se va de la lista. Las ventas que le hiciste no se borran."
            confirmLabel="Sí, eliminar"
          />
        </div>
      </ResetOnVisit>
    </div>
  );
}
