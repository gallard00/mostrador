import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { LogoutButton } from "@/components/logout-button";
import { requireUser } from "@/lib/auth/session";
import { listMyOrganizations } from "@/lib/organizations/membership";

export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col px-5 pt-[12vh] pb-10">
      <Suspense fallback={<p className="text-muted-foreground">Cargando…</p>}>
        <Home />
      </Suspense>
    </main>
  );
}

/** Lleva a cada uno a lo suyo: la app instalada en el celular siempre abre acá. */
async function Home() {
  const user = await requireUser();
  if (user.isSuperadmin) redirect("/admin");

  const organizations = await listMyOrganizations();
  if (organizations.length === 1) redirect(`/${organizations[0].slug}`);
  if (organizations.length > 1) return <OrganizationPicker organizations={organizations} />;

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Todavía no tenés un negocio</h1>
      <p className="mt-2 mb-6 text-muted-foreground">
        Ingresaste como {user.email}. Avisale a quien te dio el acceso para que te asigne uno.
      </p>
      <LogoutButton />
    </>
  );
}

type OrganizationPickerProps = { organizations: { id: string; name: string; slug: string }[] };

function OrganizationPicker({ organizations }: OrganizationPickerProps) {
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">¿Qué negocio querés abrir?</h1>
      <ul className="mt-6 mb-6 divide-y overflow-hidden rounded-lg border bg-card">
        {organizations.map((organization) => (
          <li key={organization.id}>
            <Link
              href={`/${organization.slug}`}
              className="flex min-h-14 items-center gap-3 px-4 py-3 font-medium transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:outline-none"
            >
              <span className="min-w-0 flex-1 truncate">{organization.name}</span>
              <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
      <LogoutButton />
    </>
  );
}
