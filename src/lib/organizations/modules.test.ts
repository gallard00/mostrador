import { expect, test } from "vitest";

import { toggleModule, type Module } from "@/lib/organizations/modules";

const entry = (key: string, ...depends_on: string[]): Module => ({ key, name: key, depends_on });
const catalog = [
  entry("productos"),
  entry("stock", "productos"),
  entry("compras", "stock"),
  entry("caja"),
];

test("prender un módulo prende los que necesita, también en cadena", () => {
  expect(toggleModule(catalog, ["caja"], "compras").sort()).toEqual([
    "caja",
    "compras",
    "productos",
    "stock",
  ]);
});

test("apagar un módulo apaga los que dependen de él, también en cadena", () => {
  expect(toggleModule(catalog, ["caja", "productos", "stock", "compras"], "productos")).toEqual([
    "caja",
  ]);
});

test("apagar un módulo no apaga los que él necesita", () => {
  expect(toggleModule(catalog, ["productos", "stock"], "stock")).toEqual(["productos"]);
});
