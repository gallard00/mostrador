import { expect, test } from "vitest";

import { formatQuantity, parseQuantity } from "@/lib/products/quantity";

test("las unidades son enteras", () => {
  expect(parseQuantity(" 12 ", "unidad")).toBe(12);
  expect(parseQuantity("1.500", "unidad")).toBe(1500);
  expect(parseQuantity("1,5", "unidad")).toBeNull();
});

test("en un peso el punto y la coma son decimales", () => {
  expect(parseQuantity("0,250", "kilo")).toBe(0.25);
  expect(parseQuantity("1.500", "kilo")).toBe(1.5);
  expect(parseQuantity("1,2345", "kilo")).toBeNull();
});

test("rechaza lo que no es una cantidad", () => {
  for (const text of ["", "-1", "dos", "9999999"]) {
    expect(parseQuantity(text, "unidad")).toBeNull();
    expect(parseQuantity(text, "kilo")).toBeNull();
  }
});

test("muestra los kilos con su unidad", () => {
  expect(formatQuantity(1500, "unidad")).toBe("1.500");
  expect(formatQuantity(-0.25, "kilo")).toBe("-0,25 kg");
});
