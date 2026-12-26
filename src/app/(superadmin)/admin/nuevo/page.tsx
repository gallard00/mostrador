import type { Metadata } from "next";

import { BackLink } from "@/app/(superadmin)/admin/_components/back-link";
import { NewOrganization } from "@/app/(superadmin)/admin/nuevo/new-organization";
import { requireSuperadmin } from "@/lib/auth/session";
import { listModules } from "@/lib/organizations/queries";

export const metadata: Metadata = { title: "Nuevo negocio" };

export default async function NewOrganizationPage() {
  await requireSuperadmin();
  const catalog = await listModules();

  return (
    <div className="mx-auto max-w-xl">
      <BackLink />
      <NewOrganization catalog={catalog} />
    </div>
  );
}
