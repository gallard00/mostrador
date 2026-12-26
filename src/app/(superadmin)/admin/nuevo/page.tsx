import type { Metadata } from "next";

import { NewOrganization } from "@/app/(superadmin)/admin/nuevo/new-organization";
import { BackLink } from "@/components/back-link";
import { ResetOnVisit } from "@/components/reset-on-visit";
import { requireSuperadmin } from "@/lib/auth/session";
import { listModules } from "@/lib/organizations/queries";

export const metadata: Metadata = { title: "Nuevo negocio" };

export default async function NewOrganizationPage() {
  await requireSuperadmin();
  const catalog = await listModules();

  return (
    <div className="mx-auto max-w-xl">
      <BackLink href="/admin">Negocios</BackLink>
      {/* Si no, reaparecerían la contraseña y los datos del negocio anterior. */}
      <ResetOnVisit>
        <NewOrganization catalog={catalog} />
      </ResetOnVisit>
    </div>
  );
}
