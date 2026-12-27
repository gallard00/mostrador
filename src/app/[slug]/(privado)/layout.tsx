import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { MainMenu } from "@/app/[slug]/(privado)/_components/main-menu";
import { Notice } from "@/app/[slug]/(privado)/_components/notice";
import { buildMenuFor } from "@/app/[slug]/(privado)/_modules/menu";
import { MODULE_MANIFESTS } from "@/app/[slug]/(privado)/_modules/registry";
import { LogoutButton } from "@/components/logout-button";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/session";
import { getOrganizationBySlug } from "@/lib/organizations/membership";
import { accessTo } from "@/lib/organizations/membership-rules";

type OrganizationLayoutProps = LayoutProps<"/[slug]">;

export async function generateMetadata({
  params,
}: Pick<OrganizationLayoutProps, "params">): Promise<Metadata> {
  const { slug } = await params;
  const organization = await getOrganizationBySlug(slug);
  if (!organization) return { title: "Negocio no encontrado" };
  return { title: { absolute: organization.name, template: `%s · ${organization.name}` } };
}

export default function OrganizationLayout(props: OrganizationLayoutProps) {
  return (
    <Suspense fallback={<p className="p-5 text-muted-foreground">Cargando…</p>}>
      <OrganizationShell {...props} />
    </Suspense>
  );
}

async function OrganizationShell({ children, params }: OrganizationLayoutProps) {
  const { slug } = await params;
  const [user, organization] = await Promise.all([requireUser(), getOrganizationBySlug(slug)]);
  const access = accessTo(organization);

  if (!organization || access === "not-found") {
    return (
      <Notice title="No encontramos este negocio">
        <p className="break-words text-muted-foreground">
          Ingresaste como {user.email}. Revisá que el link esté bien escrito o salí para entrar con
          otra cuenta.
        </p>
        <LogoutButton />
      </Notice>
    );
  }

  if (access === "not-member") {
    return (
      <Notice title={organization.name}>
        <p className="text-muted-foreground">
          El link funciona. Acá adentro solo entran el dueño y sus empleados.
        </p>
        <Button asChild variant="outline">
          <Link href={`/admin/negocios/${organization.id}`}>Administrar este negocio</Link>
        </Button>
      </Notice>
    );
  }

  if (access === "suspended") {
    return (
      <Notice title={`${organization.name} está suspendido`}>
        <p className="text-muted-foreground">
          Por ahora no se puede usar. Tus datos están guardados. Para reactivarlo, escribile a quien
          te dio el acceso.
        </p>
        <LogoutButton />
      </Notice>
    );
  }

  return (
    // El menú es fijo: los espacios de la izquierda y de abajo evitan que tape el contenido.
    <div className="flex flex-1 flex-col pb-20 lg:pb-0 lg:pl-64">
      <header className="border-b bg-card">
        <div className="mx-auto flex w-full max-w-4xl items-center gap-4 px-5 py-3">
          <p className="min-w-0 flex-1 truncate text-lg font-semibold lg:text-xl">
            {organization.name}
          </p>
          <p className="hidden min-w-0 truncate text-sm text-muted-foreground lg:block">
            {user.email}
          </p>
          <LogoutButton />
        </div>
      </header>
      <MainMenu homeHref={`/${slug}`} items={buildMenuFor(MODULE_MANIFESTS, organization)} />
      <main className="mx-auto w-full max-w-4xl flex-1 px-5 pt-6 pb-8 lg:pt-8">{children}</main>
    </div>
  );
}
