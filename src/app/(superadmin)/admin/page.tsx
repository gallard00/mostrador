import { ChevronRight, Plus } from "lucide-react";
import Link from "next/link";

import { StatusBadge } from "@/app/(superadmin)/admin/_components/status-badge";
import { Button } from "@/components/ui/button";
import { requireSuperadmin } from "@/lib/auth/session";
import { BUSINESS_TYPE_INFO } from "@/lib/organizations/business-types";
import { listOrganizations } from "@/lib/organizations/queries";

export default async function AdminPage() {
  await requireSuperadmin();
  const organizations = await listOrganizations();

  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Negocios</h1>
        <Button asChild>
          <Link href="/admin/nuevo">
            <Plus />
            Nuevo negocio
          </Link>
        </Button>
      </div>

      {organizations.length === 0 ? (
        <p className="mt-6 text-muted-foreground">
          Todavía no hay negocios. Cargá el primero y te damos el link para pasarle al dueño.
        </p>
      ) : (
        <ul className="mt-6 divide-y overflow-hidden rounded-lg border bg-card">
          {organizations.map((organization) => (
            <li key={organization.id}>
              <Link
                href={`/admin/negocios/${organization.id}`}
                className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{organization.name}</p>
                  <p className="truncate text-sm text-muted-foreground">
                    {BUSINESS_TYPE_INFO[organization.business_type].label} · /{organization.slug}
                  </p>
                </div>
                {organization.status === "suspendido" && <StatusBadge status="suspendido" />}
                <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
