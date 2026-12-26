import { Tag } from "lucide-react";

import type { ModuleManifest } from "@/app/[slug]/(privado)/_modules/manifest";

export const manifest: ModuleManifest = {
  key: "productos",
  name: "Productos",
  icon: Tag,
  dependsOn: [],
  menu: [{ label: "Productos", path: "/productos" }],
};
