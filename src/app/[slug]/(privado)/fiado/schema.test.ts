import { expect, test } from "vitest";

import { describeBalance } from "@/app/[slug]/(privado)/fiado/balance";
import { parseCredit, parsePayment } from "@/app/[slug]/(privado)/fiado/schema";
import { formatMoney } from "@/lib/money";

const customerId = "c1000000-0000-0000-0000-000000000000";

function form(fields: Record<string, string>) {
  const formData = new FormData();
  for (const [field, value] of Object.entries(fields)) formData.set(field, value);
  return formData;
}

test("para anotar hace falta el cliente y un monto; el detalle es opcional", () => {
  expect(parseCredit(form({ customerId, amount: "1.500", description: " " })).data).toEqual({
    customerId,
    amount: 1500,
  });
  expect(parseCredit(form({ amount: "0" })).errors).toEqual({
    customerId: expect.stringMatching(/a quién/),
    amount: expect.stringMatching(/más que cero/),
  });
});

test("una deuda se paga con plata, no fiando", () => {
  expect(parsePayment(form({ amount: "500,50", method: "qr" })).data).toEqual({
    amount: 500.5,
    method: "qr",
  });
  expect(parsePayment(form({ amount: "500", method: "fiado" })).errors?.method).toMatch(/Elegí/);
});

test("el saldo se cuenta en palabras", () => {
  expect(describeBalance(0)).toBe("Al día");
  expect(describeBalance(1500)).toBe(`Debe ${formatMoney(1500)}`);
  expect(describeBalance(-200)).toBe(`A favor ${formatMoney(200)}`);
});
