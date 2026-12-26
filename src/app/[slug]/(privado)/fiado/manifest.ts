import { NotebookPen } from "lucide-react";

import type { ModuleManifest } from "@/app/[slug]/(privado)/_modules/manifest";

export const manifest: ModuleManifest = {
  key: "fiado",
  name: "Fiado",
  icon: NotebookPen,
  dependsOn: ["clientes"],
  menu: [{ label: "Fiado", path: "/fiado" }],
};
