import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";

import { StatusBadge } from "@/app/(superadmin)/admin/_components/status-badge";
import { resetOwnerPassword } from "@/app/(superadmin)/admin/negocios/[id]/actions";
import { ModulesForm } from "@/app/(superadmin)/admin/negocios/[id]/modules-form";
import { StatusForm } from "@/app/(superadmin)/admin/negocios/[id]/status-form";
import { BackLink } from "@/components/back-link";
import { PasswordResetForm } from "@/components/password-reset-form";
import { getAccounts } from "@/lib/auth/accounts";
import { requireSuperadmin } from "@/lib/auth/session";
import { BUSINESS_TYPE_INFO } from "@/lib/organizations/business-types";
import { getOrganization, listModules } from "@/lib/organizations/queries";
import { getOrganizationUrl } from "@/lib/organizations/url";

export const metadata: Metadata = { title: "Negocio" };

export default async function OrganizationPage({
  params,
}: PageProps<"/admin/negocios/[id]">) {
  await requireSuperadmin();

  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  const [organization, catalog] = await Promise.all([getOrganization(id), listModules()]);
  if (!organization) notFound();

  const [owners, url] = await Promise.all([
    getAccounts(organization.adminIds),
    getOrganizationUrl(organization.slug),
  ]);

  return (
    <div className="mx-auto max-w-xl">
      <BackLink href="/admin">Negocios</BackLink>
      <header className="mt-4">
        <div className="flex items-center gap-3">
          <h1 className="min-w-0 text-2xl font-semibold tracking-tight break-words">
            {organization.name}
          </h1>
          <StatusBadge status={organization.status} />
        </div>
        <p className="mt-1 text-muted-foreground">
          {BUSINESS_TYPE_INFO[organization.business_type].label}
        </p>
        <a href={url} className="mt-1 inline-block break-all text-primary underline">
          {url}
        </a>
      </header>

      <Section title="Módulos">
        <ModulesForm
          organizationId={organization.id}
          catalog={catalog}
          enabledModules={organization.enabledModules}
        />
      </Section>

      <Section title={owners.length > 1 ? "Dueños" : "Dueño"}>
        <ul className="grid gap-6">
          {owners.map((owner) => (
            <li key={owner.id}>
              {owner.name && <p className="font-medium">{owner.name}</p>}
              <p className="break-all text-muted-foreground">{owner.email}</p>
              <div className="mt-3">
                <PasswordResetForm
                  action={resetOwnerPassword.bind(null, organization.id, owner.id)}
                />
              </div>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Estado">
        <StatusForm organizationId={organization.id} status={organization.status} />
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="mb-3 text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}
