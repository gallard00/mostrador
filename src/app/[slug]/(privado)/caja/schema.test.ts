import { expect, test } from "vitest";

import { describeDifference } from "@/app/[slug]/(privado)/caja/difference";
import { parseCashCount, parseSale, parseWithdrawal } from "@/app/[slug]/(privado)/caja/schema";
import { formatMoney } from "@/lib/money";
import { MONEY_METHODS, PAYMENT_METHODS } from "@/lib/payments/methods";
import { Constants } from "@/lib/supabase/database.types";

function form(fields: Record<string, string>) {
  const formData = new FormData();
  for (const [field, value] of Object.entries(fields)) formData.set(field, value);
  return formData;
}

test("una venta simple lleva solo monto y medio de pago", () => {
  const sale = parseSale(
    form({ amount: "1.500", method: "efectivo", customerId: "", description: " " }),
  );
  expect(sale.data).toEqual({ items: [], payments: [{ method: "efectivo", amount: 1500 }] });
});

test("una venta se puede cobrar con dos medios distintos", () => {
  const split = { amount: "1000", method: "efectivo", secondAmount: "500,50" };

  expect(parseSale(form({ ...split, secondMethod: "qr" })).data?.payments).toEqual([
    { method: "efectivo", amount: 1000 },
    { method: "qr", amount: 500.5 },
  ]);
  expect(parseSale(form({ ...split, secondMethod: "efectivo" })).errors?.secondMethod).toMatch(
    /distinto/,
  );
  expect(
    parseSale(form({ ...split, secondAmount: "", secondMethod: "qr" })).errors?.secondAmount,
  ).toMatch(/Escribí el monto/);
});

test("para fiar, todo o una parte, hay que decir a quién", () => {
  const customerId = "c1000000-0000-0000-0000-000000000000";
  const split = {
    amount: "1000",
    method: "efectivo",
    secondAmount: "500",
    secondMethod: "fiado",
  };

  expect(parseSale(form({ amount: "1000", method: "fiado" })).errors?.customerId).toMatch(/a quién/);
  expect(parseSale(form(split)).errors?.customerId).toMatch(/a quién/);
  expect(parseSale(form({ ...split, customerId })).data?.payments[1]).toEqual({
    method: "fiado",
    amount: 500,
  });
});

test("una venta puede llevar productos, cada uno con su cantidad", () => {
  const productId = "a1000000-0000-0000-0000-000000000000";
  const sell = (quantity: string) => {
    const formData = form({ amount: "1.500", method: "efectivo" });
    formData.append("productId", productId);
    formData.append("quantity", quantity);
    return parseSale(formData);
  };

  expect(sell("0,250").data?.items).toEqual([{ productId, quantity: 0.25 }]);
  expect(sell("").errors?.items).toMatch(/cuánto pesa/);
  expect(sell("0").errors?.items).toMatch(/cuánto pesa/);
});

test("no se vende por cero, pero la caja puede abrir o cerrar en cero", () => {
  expect(parseSale(form({ amount: "0", method: "efectivo" })).errors?.amount).toMatch(/más que cero/);
  expect(parseCashCount(form({ amount: "0" })).data).toEqual({ amount: 0 });
  expect(parseCashCount(form({ amount: "" })).errors?.amount).toMatch(/Escribí el monto/);
});

test("un retiro lleva un monto y para qué fue", () => {
  expect(parseWithdrawal(form({ amount: "5.000", description: " Panadero " })).data).toEqual({
    amount: 5000,
    description: "Panadero",
  });
  expect(parseWithdrawal(form({ amount: "0", description: " " })).errors).toEqual({
    amount: "Tiene que ser más que cero.",
    description: "Escribí para qué es.",
  });
});

test("los medios de pago son los mismos que en la base", () => {
  expect(PAYMENT_METHODS).toEqual(Constants.public.Enums.payment_method);
  expect(MONEY_METHODS).not.toContain("fiado");
});

test("explica la diferencia de un cierre", () => {
  expect(describeDifference(0)).toBe("Justo");
  expect(describeDifference(-200)).toBe(`Faltan ${formatMoney(200)}`);
  expect(describeDifference(50.5)).toBe(`Sobran ${formatMoney(50.5)}`);
});
