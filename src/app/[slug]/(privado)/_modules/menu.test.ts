import { readdirSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";

import { buildMenu, buildMenuFor } from "@/app/[slug]/(privado)/_modules/menu";
import { MODULE_MANIFESTS } from "@/app/[slug]/(privado)/_modules/registry";

test("el menú tiene solo los módulos prendidos, en el orden de los manifiestos", () => {
  const menu = buildMenu(MODULE_MANIFESTS, {
    slug: "la-vid",
    enabledModules: ["reportes", "clientes", "caja"],
  });

  expect(menu.map(({ label, href }) => [label, href])).toEqual([
    ["Caja", "/la-vid/caja"],
    ["Clientes", "/la-vid/clientes"],
    ["Reportes", "/la-vid/reportes"],
  ]);
});

test("solo el dueño ve Empleados, después de los módulos", () => {
  const labelsFor = (role: "admin" | "empleado") =>
    buildMenuFor(MODULE_MANIFESTS, { slug: "la-vid", role, enabledModules: ["caja"] }).map(
      ({ label }) => label,
    );

  expect(labelsFor("admin")).toEqual(["Caja", "Empleados"]);
  expect(labelsFor("empleado")).toEqual(["Caja"]);
});

test("los manifiestos coinciden con el catálogo de la base", () => {
  const byKey = (a: { key: string }, b: { key: string }) => a.key.localeCompare(b.key);
  const declared = MODULE_MANIFESTS.map(({ key, name, dependsOn }) => ({
    key,
    name,
    dependsOn: [...dependsOn],
  }));

  expect(declared.sort(byKey)).toEqual(readCatalog().sort(byKey));
});

/** Las filas ('clave', 'Nombre', '{dependencias}') que las migraciones cargan en `modules`. */
function readCatalog() {
  const folder = "supabase/migrations";
  const sql = readdirSync(folder)
    .map((file) => readFileSync(`${folder}/${file}`, "utf8"))
    .join("\n");
  const inserts = sql.match(/insert into public\.modules\b[^;]*;/g) ?? [];
  return [...inserts.join("\n").matchAll(/\('(\w+)', '([^']+)', '\{([^}]*)\}'\)/g)].map(
    ([, key, name, dependencies]) => ({
      key,
      name,
      dependsOn: dependencies ? dependencies.split(",") : [],
    }),
  );
}
