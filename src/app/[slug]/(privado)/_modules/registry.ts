import { manifest as caja } from "@/app/[slug]/(privado)/caja/manifest";
import { manifest as clientes } from "@/app/[slug]/(privado)/clientes/manifest";
import { manifest as fiado } from "@/app/[slug]/(privado)/fiado/manifest";
import { manifest as productos } from "@/app/[slug]/(privado)/productos/manifest";
import { manifest as reportes } from "@/app/[slug]/(privado)/reportes/manifest";
import { manifest as stock } from "@/app/[slug]/(privado)/stock/manifest";
import { manifest as turnos } from "@/app/[slug]/(privado)/turnos/manifest";
import type { ModuleManifest } from "@/app/[slug]/(privado)/_modules/manifest";

/**
 * Los módulos de la app. Agregar uno es sumar su carpeta y una línea acá.
 * El orden es el del menú: primero lo que más se usa en el día, porque en el
 * celular la barra de abajo muestra solo los primeros.
 */
export const MODULE_MANIFESTS: readonly ModuleManifest[] = [
  caja,
  turnos,
  productos,
  stock,
  fiado,
  clientes,
  reportes,
];
