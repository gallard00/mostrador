import { Banknote } from "lucide-react";

import type { ModuleManifest } from "@/app/[slug]/(privado)/_modules/manifest";

export const manifest: ModuleManifest = {
  key: "caja",
  name: "Caja",
  icon: Banknote,
  dependsOn: [],
  menu: [{ label: "Caja", path: "/caja" }],
};
