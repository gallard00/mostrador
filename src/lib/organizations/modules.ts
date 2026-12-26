import type { Tables } from "@/lib/supabase/database.types";

/** Fila del catálogo de módulos (tabla `modules`). */
export type Module = Tables<"modules">;

/**
 * Prende o apaga un módulo y arrastra a los relacionados: al prenderlo, los que
 * necesita; al apagarlo, los que dependen de él. La base aplica la misma regla con
 * un trigger; acá sirve para mostrar el resultado antes de guardar.
 */
export function toggleModule(
  catalog: readonly Module[],
  selected: readonly string[],
  key: string,
): string[] {
  if (selected.includes(key)) {
    const removed = collect(key, (current) =>
      catalog.filter((module) => module.depends_on.includes(current)).map((module) => module.key),
    );
    return selected.filter((current) => !removed.has(current));
  }
  const added = collect(
    key,
    (current) => catalog.find((module) => module.key === current)?.depends_on ?? [],
  );
  return [...new Set([...selected, ...added])];
}

/** La clave inicial más todas a las que se llega siguiendo `next`. */
function collect(start: string, next: (key: string) => readonly string[]) {
  const found = new Set([start]);
  // Un Set se puede recorrer mientras crece: también pasa por lo recién agregado.
  for (const key of found) {
    for (const related of next(key)) found.add(related);
  }
  return found;
}
