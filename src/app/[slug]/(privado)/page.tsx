import Link from "next/link";

import { buildMenuFor } from "@/app/[slug]/(privado)/_modules/menu";
import { MODULE_MANIFESTS } from "@/app/[slug]/(privado)/_modules/registry";
import { requireOrganization } from "@/lib/organizations/membership";

export default async function OrganizationHomePage({ params }: PageProps<"/[slug]">) {
  const { slug } = await params;
  const organization = await requireOrganization(slug);
  const items = buildMenuFor(MODULE_MANIFESTS, organization);

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">¿Qué querés hacer?</h1>
      {organization.enabledModules.length === 0 && (
        <p className="mt-2 text-muted-foreground">
          Tu negocio todavía no tiene nada activado. Escribile a quien te dio el acceso.
        </p>
      )}
      {items.length > 0 && (
        <ul className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
          {items.map(({ href, label, icon: Icon }) => (
            <li key={href}>
              <Link
                href={href}
                className="flex min-h-28 flex-col items-center justify-center gap-3 rounded-lg border border-primary/40 bg-card p-4 text-center text-lg font-medium text-primary transition-colors outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                <Icon className="size-7" aria-hidden />
                {label}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
