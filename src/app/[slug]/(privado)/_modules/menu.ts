import { UserCog, type LucideIcon } from "lucide-react";

import type { ModuleManifest } from "@/app/[slug]/(privado)/_modules/manifest";
import type { Enums } from "@/lib/supabase/database.types";

export type MenuItem = { label: string; href: string; icon: LucideIcon };

/** Los ítems de los módulos prendidos, en el orden de los manifiestos. */
export function buildMenu(
  manifests: readonly ModuleManifest[],
  { slug, enabledModules }: { slug: string; enabledModules: readonly string[] },
): MenuItem[] {
  return manifests
    .filter((manifest) => enabledModules.includes(manifest.key))
    .flatMap(({ icon, menu }) =>
      menu.map(({ label, path }) => ({ label, href: `/${slug}${path}`, icon })),
    );
}

type Visited = {
  slug: string;
  role: Enums<"membership_role"> | null;
  enabledModules: readonly string[];
};

/** El menú de quien entró: los módulos prendidos y, al final, lo que es solo del dueño. */
export function buildMenuFor(
  manifests: readonly ModuleManifest[],
  organization: Visited,
): MenuItem[] {
  const modules = buildMenu(manifests, organization);
  if (organization.role !== "admin") return modules;
  return [
    ...modules,
    { label: "Empleados", href: `/${organization.slug}/empleados`, icon: UserCog },
  ];
}
