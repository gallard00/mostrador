import { expect, test } from "vitest";

import { parseCustomer } from "@/app/[slug]/(privado)/clientes/schema";

function form(fields: Record<string, string>) {
  const formData = new FormData();
  for (const [field, value] of Object.entries(fields)) formData.set(field, value);
  return formData;
}

test("solo el nombre es obligatorio", () => {
  expect(parseCustomer(form({ name: " Marta ", phone: "", notes: " " })).data).toEqual({
    name: "Marta",
    phone: null,
    notes: null,
  });
  expect(parseCustomer(form({ name: " " })).errors).toEqual({ name: "Escribí el nombre." });
});

test("el teléfono acepta la forma en que lo escribe cada uno, pero no letras", () => {
  expect(parseCustomer(form({ name: "Marta", phone: "+54 9 (11) 5555-5555" })).errors).toBeNull();
  expect(parseCustomer(form({ name: "Marta", phone: "preguntar" })).errors?.phone).toMatch(
    /solo números/,
  );
});
