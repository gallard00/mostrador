import { CalendarDays } from "lucide-react";

import type { ModuleManifest } from "@/app/[slug]/(privado)/_modules/manifest";

export const manifest: ModuleManifest = {
  key: "turnos",
  name: "Turnos",
  icon: CalendarDays,
  dependsOn: ["clientes"],
  menu: [{ label: "Turnos", path: "/turnos" }],
};
