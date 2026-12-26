import { expect, test } from "vitest";

import { addMoney, formatMoney, parseMoney } from "@/lib/money";

test.each([
  ["1500", 1500],
  ["1.500", 1500],
  ["$ 1.234.567,50", 1234567.5],
  ["1500,5", 1500.5],
  ["1500.50", 1500.5],
  ["0", 0],
])("lee %s como %d", (text, amount) => {
  expect(parseMoney(text)).toBe(amount);
});

test.each(["", "abc", "-5", "1,500.00", "1.50.0", "10,555", "99999999999"])(
  "no acepta %s",
  (text) => {
    expect(parseMoney(text)).toBeNull();
  },
);

test("muestra pesos, con centavos solo si hay", () => {
  // Intl separa el signo con un espacio que no se corta.
  expect(formatMoney(1500)).toBe("$\u00a01.500");
  expect(formatMoney(1500.5)).toBe("$\u00a01.500,50");
});

test("suma sin errores de redondeo", () => {
  expect(addMoney(0.1, 0.2)).toBe(0.3);
  expect(addMoney(1000, -1000.1)).toBe(-0.1);
});
