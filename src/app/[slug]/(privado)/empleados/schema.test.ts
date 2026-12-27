import { expect, test } from "vitest";

import { parseEmployee } from "@/app/[slug]/(privado)/empleados/schema";

function form(fields: Record<string, string>) {
  const formData = new FormData();
  for (const [field, value] of Object.entries(fields)) formData.set(field, value);
  return formData;
}

test("limpia el nombre y el email", () => {
  expect(parseEmployee(form({ name: " Juan ", email: " Juan@Example.com " })).data).toEqual({
    name: "Juan",
    email: "juan@example.com",
  });
});

test("avisa en cada campo que está mal", () => {
  expect(parseEmployee(form({ email: "juan" })).errors).toEqual({
    name: "Escribí el nombre.",
    email: "Escribí un email válido.",
  });
});
