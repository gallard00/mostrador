import { readdirSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";

import { NEXT_STATUSES } from "@/app/[slug]/(privado)/turnos/status";

test("los cambios de estado son los mismos que en la base", () => {
  const declared = Object.entries(NEXT_STATUSES).flatMap(([from, next]) =>
    next.map((to) => `${from} → ${to}`),
  );
  expect(declared.sort()).toEqual(readTransitions().sort());
});

/** Las filas ('desde', 'hasta') que las migraciones cargan en `appointment_transitions`. */
function readTransitions() {
  const folder = "supabase/migrations";
  const sql = readdirSync(folder)
    .map((file) => readFileSync(`${folder}/${file}`, "utf8"))
    .join("\n");
  const inserts = sql.match(/insert into private\.appointment_transitions\b[^;]*;/g) ?? [];
  return [...inserts.join("\n").matchAll(/\('(\w+)', '(\w+)'\)/g)].map(
    ([, from, to]) => `${from} → ${to}`,
  );
}
