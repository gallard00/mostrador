import type { LucideIcon } from "lucide-react";

/** Lo que un módulo declara sobre sí mismo. La app arma el menú solo con esto. */
export type ModuleManifest = {
  /** La misma clave que en la tabla `modules`. */
  key: string;
  name: string;
  icon: LucideIcon;
  /** Módulos que necesita. Los prende la base; un test controla que coincidan. */
  dependsOn: readonly string[];
  /** `path` es la ruta adentro del negocio: "/caja" termina en /la-vid/caja. */
  menu: readonly { label: string; path: `/${string}` }[];
};
