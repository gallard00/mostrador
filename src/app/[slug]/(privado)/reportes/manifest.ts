import { ChartColumn } from "lucide-react";

import type { ModuleManifest } from "@/app/[slug]/(privado)/_modules/manifest";

export const manifest: ModuleManifest = {
  key: "reportes",
  name: "Reportes",
  icon: ChartColumn,
  dependsOn: [],
  menu: [{ label: "Reportes", path: "/reportes" }],
};
