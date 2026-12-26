import { expect, test } from "vitest";

import { matchesSearch } from "@/lib/text";

test("busca sin importar acentos, mayúsculas ni el orden de las palabras", () => {
  expect(matchesSearch("José Núñez", "jose")).toBe(true);
  expect(matchesSearch("José Núñez", "nunez JO")).toBe(true);
  expect(matchesSearch("José Núñez", "")).toBe(true);
  expect(matchesSearch("José Núñez", "jose perez")).toBe(false);
});
