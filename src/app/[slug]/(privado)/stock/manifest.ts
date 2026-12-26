import { Boxes } from "lucide-react";

import type { ModuleManifest } from "@/app/[slug]/(privado)/_modules/manifest";

export const manifest: ModuleManifest = {
  key: "stock",
  name: "Stock",
  icon: Boxes,
  dependsOn: ["productos"],
  menu: [{ label: "Stock", path: "/stock" }],
};
