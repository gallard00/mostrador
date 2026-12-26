import { expect, test } from "vitest";

import { isLow, lowFirst, type StockProduct } from "@/app/[slug]/(privado)/stock/level";
import { parseArrival, parseCount, parseMinimum } from "@/app/[slug]/(privado)/stock/schema";

function form(quantity: string, unit = "unidad") {
  const formData = new FormData();
  formData.set("quantity", quantity);
  formData.set("unit", unit);
  return formData;
}

function product(name: string, level: StockProduct["level"]): StockProduct {
  return { id: name, name, unit: "unidad", level };
}

test("lo que llega es más que cero, pero se puede contar cero", () => {
  expect(parseArrival(form("0")).errors?.quantity).toMatch(/más que cero/);
  expect(parseCount(form("0")).data).toEqual({ quantity: 0 });
});

test("la cantidad se lee según cómo se vende el producto", () => {
  expect(parseCount(form("2,5", "kilo")).data).toEqual({ quantity: 2.5 });
  expect(parseCount(form("2,5")).errors?.quantity).toMatch(/número entero/);
  expect(parseCount(form("2", "litro")).data).toBeNull();
});

test("un aviso vacío se saca", () => {
  expect(parseMinimum(form(" ")).data).toEqual({ quantity: null });
  expect(parseMinimum(form("3")).data).toEqual({ quantity: 3 });
});

test("queda poco al llegar al aviso, o a cero si no hay aviso", () => {
  expect(isLow(product("a", { quantity: 3, min_quantity: 3 }))).toBe(true);
  expect(isLow(product("a", { quantity: 1, min_quantity: null }))).toBe(false);
  expect(isLow(product("a", { quantity: -1, min_quantity: null }))).toBe(true);
  expect(isLow(product("a", null))).toBe(false);
});

test("lo que hay que reponer va primero", () => {
  const products = [
    product("Arroz", { quantity: 9, min_quantity: null }),
    product("Leche", { quantity: 0, min_quantity: null }),
    product("Pan", null),
  ];
  expect(lowFirst(products).map(({ name }) => name)).toEqual(["Leche", "Arroz", "Pan"]);
});
