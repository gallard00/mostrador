import { expect, test } from "vitest";

import { parseNewOrganization } from "@/app/(superadmin)/admin/nuevo/schema";

function form(overrides: Record<string, string> = {}, modules = ["caja", "clientes"]) {
  const formData = new FormData();
  const fields = {
    name: " La Vid ",
    slug: "la-vid",
    businessType: "almacen",
    ownerName: "Ana",
    ownerEmail: " Ana@Example.com ",
    ...overrides,
  };
  for (const [field, value] of Object.entries(fields)) formData.set(field, value);
  for (const key of modules) formData.append("modules", key);
  return formData;
}

test("acepta un alta completa y limpia los datos", () => {
  expect(parseNewOrganization(form())).toEqual({
    data: {
      name: "La Vid",
      slug: "la-vid",
      businessType: "almacen",
      modules: ["caja", "clientes"],
      ownerName: "Ana",
      ownerEmail: "ana@example.com",
    },
    errors: null,
  });
});

test("marca un error por cada campo que falta", () => {
  const { errors } = parseNewOrganization(new FormData());
  expect(Object.keys(errors ?? {}).sort()).toEqual([
    "businessType",
    "modules",
    "name",
    "ownerEmail",
    "ownerName",
    "slug",
  ]);
});

test("rechaza un link reservado y un rubro inventado", () => {
  expect(parseNewOrganization(form({ slug: "admin" })).errors?.slug).toMatch(/reservada/);
  expect(parseNewOrganization(form({ businessType: "banco" })).errors?.businessType).toBeTruthy();
});
