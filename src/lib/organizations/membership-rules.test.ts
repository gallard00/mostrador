import { expect, test } from "vitest";

import { accessTo, canUseModule } from "@/lib/organizations/membership-rules";

const laVid = { status: "activo", role: "empleado", enabledModules: ["caja"] } as const;

test.each([
  ["un negocio que no existe o es ajeno", null, "not-found"],
  ["el superadmin, que no es miembro", { ...laVid, role: null }, "not-member"],
  ["un miembro de un negocio suspendido", { ...laVid, status: "suspendido" }, "suspended"],
  ["un miembro de un negocio activo", laVid, "granted"],
] as const)("%s", (_case, organization, expected) => {
  expect(accessTo(organization)).toBe(expected);
});

test("un módulo se usa solo si está prendido y el negocio se puede operar", () => {
  expect(canUseModule(laVid, "caja")).toBe(true);
  expect(canUseModule(laVid, "fiado")).toBe(false);
  expect(canUseModule({ ...laVid, status: "suspendido" }, "caja")).toBe(false);
  expect(canUseModule({ ...laVid, role: null }, "caja")).toBe(false);
  expect(canUseModule(null, "caja")).toBe(false);
});
