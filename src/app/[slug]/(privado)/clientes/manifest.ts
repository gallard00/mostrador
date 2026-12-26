import { Users } from "lucide-react";

import type { ModuleManifest } from "@/app/[slug]/(privado)/_modules/manifest";

export const manifest: ModuleManifest = {
  key: "clientes",
  name: "Clientes",
  icon: Users,
  dependsOn: [],
  menu: [{ label: "Clientes", path: "/clientes" }],
};
