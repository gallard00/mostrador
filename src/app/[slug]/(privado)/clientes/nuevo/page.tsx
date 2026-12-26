import { CustomerForm } from "@/app/[slug]/(privado)/clientes/_components/customer-form";
import { createCustomer } from "@/app/[slug]/(privado)/clientes/actions";
import { manifest } from "@/app/[slug]/(privado)/clientes/manifest";
import { BackLink } from "@/components/back-link";
import { ResetOnVisit } from "@/components/reset-on-visit";
import { requireModule } from "@/lib/organizations/membership";

export default async function NewCustomerPage({ params }: PageProps<"/[slug]/clientes/nuevo">) {
  const { slug } = await params;
  await requireModule(slug, manifest.key);

  return (
    <div className="mx-auto max-w-xl">
      <BackLink href={`/${slug}/clientes`}>Clientes</BackLink>
      <h1 className="mt-4 mb-6 text-2xl font-semibold tracking-tight">Nuevo cliente</h1>
      <ResetOnVisit>
        <CustomerForm action={createCustomer.bind(null, slug)} />
      </ResetOnVisit>
    </div>
  );
}
