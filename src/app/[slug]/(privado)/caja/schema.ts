import { z } from "zod";

import { PAYMENT_METHODS, type PaymentMethod } from "@/app/[slug]/(privado)/caja/payment-methods";
import { readText, validate, type FieldErrors } from "@/lib/forms";
import { parseMoney } from "@/lib/money";
import { isUuid } from "@/lib/uuid";

const WRITE_AMOUNT = "Escribí el monto. Por ejemplo: 1.500.";

const money = z.string().transform((text, context) => {
  const amount = parseMoney(text);
  if (amount !== null) return amount;
  context.addIssue({ code: "custom", message: WRITE_AMOUNT });
  return z.NEVER;
});
const payment = money.refine((amount) => amount > 0, "Tiene que ser más que cero.");
const method = z.enum(PAYMENT_METHODS, "Elegí cómo te pagaron.");

const cashCountSchema = z.object({ amount: money });

export type CashCountErrors = FieldErrors<"amount">;

/** El efectivo que se cuenta al abrir y al cerrar. Puede ser cero. */
export function parseCashCount(formData: FormData) {
  return validate(cashCountSchema, { amount: readText(formData, "amount") });
}

const saleSchema = z.object({
  amount: payment,
  method,
  // Solo llegan cuando se cobra con dos medios.
  secondAmount: payment.optional(),
  secondMethod: method.optional(),
  customerId: z.string().refine(isUuid).optional(),
  description: z.string().max(200, "Usá hasta 200 letras.").optional(),
});

export type SaleErrors = FieldErrors<keyof z.infer<typeof saleSchema>>;
export type Sale = {
  payments: { method: PaymentMethod; amount: number }[];
  customerId?: string;
  description?: string;
};

type ParsedSale = { data: Sale; errors: null } | { data: null; errors: SaleErrors };

export function parseSale(formData: FormData): ParsedSale {
  const isSplit = formData.has("secondAmount");
  const { data, errors } = validate(saleSchema, {
    amount: readText(formData, "amount"),
    method: readText(formData, "method"),
    secondAmount: isSplit ? readText(formData, "secondAmount") : undefined,
    secondMethod: isSplit ? readText(formData, "secondMethod") : undefined,
    customerId: readText(formData, "customerId") || undefined,
    description: readText(formData, "description") || undefined,
  });
  if (errors) return { data: null, errors };

  const { amount, method, secondAmount, secondMethod, ...details } = data;
  const payments = [{ method, amount }];
  if (secondAmount !== undefined && secondMethod !== undefined) {
    if (secondMethod === method) {
      return { data: null, errors: { secondMethod: "Elegí un medio distinto del primero." } };
    }
    payments.push({ method: secondMethod, amount: secondAmount });
  }
  return { data: { payments, ...details }, errors: null };
}
