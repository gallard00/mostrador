import { expect, test } from "vitest";

import { parseProduct } from "@/app/[slug]/(privado)/productos/schema";
import { UNITS } from "@/app/[slug]/(privado)/productos/units";
import { Constants } from "@/lib/supabase/database.types";

function form(fields: Record<string, string>) {
  const formData = new FormData();
  for (const [field, value] of Object.entries(fields)) formData.set(field, value);
  return formData;
}

test("un producto lleva nombre, cómo se vende y precio", () => {
  expect(parseProduct(form({ name: " Queso ", unit: "kilo", price: "12.000,50" })).data).toEqual({
    name: "Queso",
    unit: "kilo",
    price: 12000.5,
  });
  expect(Object.keys(parseProduct(form({})).errors ?? {})).toEqual(["name", "unit", "price"]);
});

test("el precio es más que cero", () => {
  expect(parseProduct(form({ name: "Pan", unit: "kilo", price: "0" })).errors?.price).toMatch(
    /más que cero/,
  );
});

test("las formas de vender son las mismas que en la base", () => {
  expect(UNITS).toEqual(Constants.public.Enums.product_unit);
});
