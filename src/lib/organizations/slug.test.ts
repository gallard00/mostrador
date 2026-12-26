import { expect, test } from "vitest";

import { isReservedSlug, isValidSlug, slugify } from "@/lib/organizations/slug";

test.each([
  ["La Vid", "la-vid"],
  ["Peluquería Ñandú", "peluqueria-nandu"],
  ["  Kiosco 24 hs. (centro) ", "kiosco-24-hs-centro"],
  ["¡¿?!", ""],
])("slugify(%j) da %j", (name, slug) => {
  expect(slugify(name)).toBe(slug);
});

test("un nombre largo da un slug válido aunque se corte en un guion", () => {
  const slug = slugify(`${"a".repeat(49)} b`);
  expect(slug).toBe("a".repeat(49));
  expect(isValidSlug(slug)).toBe(true);
});

test.each(["", "La-Vid", "la--vid", "-vid", "vid-", "almacén", "a".repeat(51)])(
  "rechaza %j",
  (slug) => {
    expect(isValidSlug(slug)).toBe(false);
  },
);

test("reconoce las palabras reservadas", () => {
  expect(isReservedSlug("admin")).toBe(true);
  expect(isReservedSlug("la-vid")).toBe(false);
});
