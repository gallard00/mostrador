import type { LucideIcon } from "lucide-react";

import type { ModuleManifest } from "@/app/[slug]/(privado)/_modules/manifest";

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
