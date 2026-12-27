import { z } from "zod";

import {
  moneyField,
  positiveMoneyField,
  readText,
  validate,
  type FieldErrors,
} from "@/lib/forms";
import { PAYMENT_METHODS, type PaymentMethod } from "@/lib/payments/methods";
import { parseQuantity } from "@/lib/products/quantity";
import { isUuid } from "@/lib/uuid";

const method = z.enum(PAYMENT_METHODS, "Elegí cómo te pagaron.");

const cashCountSchema = z.object({ amount: moneyField });

export type CashCountErrors = FieldErrors<"amount">;

/** El efectivo que se cuenta al abrir y al cerrar. Puede ser cero. */
export function parseCashCount(formData: FormData) {
  return validate(cashCountSchema, { amount: readText(formData, "amount") });
}

const withdrawalSchema = z.object({
  amount: positiveMoneyField,
  description: z.string().min(1, "Escribí para qué es.").max(200, "Usá hasta 200 letras."),
});

export type WithdrawalErrors = FieldErrors<keyof z.infer<typeof withdrawalSchema>>;

/** Efectivo que sale de la caja sin ser una venta. */
export function parseWithdrawal(formData: FormData) {
  return validate(withdrawalSchema, {
    amount: readText(formData, "amount"),
    description: readText(formData, "description"),
  });
}

// Las unidades llegan de los botones y siempre son enteras; el peso se escribe a mano.
const itemQuantity = z.string().transform((text, context) => {
  const quantity = parseQuantity(text, "kilo");
  if (quantity) return quantity;
  context.addIssue({ code: "custom", message: "Escribí cuánto pesa. Por ejemplo: 0,250." });
  return z.NEVER;
});

const saleSchema = z.object({
  items: z.array(z.object({ productId: z.string().refine(isUuid), quantity: itemQuantity })),
  amount: positiveMoneyField,
  method,
  // Solo llegan cuando se cobra con dos medios.
  secondAmount: positiveMoneyField.optional(),
  secondMethod: method.optional(),
  customerId: z.string().refine(isUuid).optional(),
  description: z.string().max(200, "Usá hasta 200 letras.").optional(),
});

export type SaleErrors = FieldErrors<keyof z.infer<typeof saleSchema>>;
export type Sale = {
  items: { productId: string; quantity: number }[];
  payments: { method: PaymentMethod; amount: number }[];
  customerId?: string;
  description?: string;
};

type ParsedSale = { data: Sale; errors: null } | { data: null; errors: SaleErrors };

export function parseSale(formData: FormData): ParsedSale {
  const isSplit = formData.has("secondAmount");
  const { data, errors } = validate(saleSchema, {
    items: readItems(formData),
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
  if (payments.some(({ method }) => method === "fiado") && !details.customerId) {
    return { data: null, errors: { customerId: "Elegí a quién le fiás." } };
  }
  return { data: { payments, ...details }, errors: null };
}

/** Cada producto llega como un `productId` y un `quantity`, en el mismo orden. */
function readItems(formData: FormData) {
  const quantities = formData.getAll("quantity");
  return formData
    .getAll("productId")
    .map((productId, index) => ({ productId, quantity: quantities[index] }));
}
