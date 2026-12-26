import { z } from "zod";

import { positiveMoneyField, readText, validate, type FieldErrors } from "@/lib/forms";
import { MONEY_METHODS } from "@/lib/payments/methods";
import { isUuid } from "@/lib/uuid";

const creditSchema = z.object({
  customerId: z.string().refine(isUuid, "Elegí a quién le fiás."),
  amount: positiveMoneyField,
  description: z.string().max(200, "Usá hasta 200 letras.").optional(),
});

export type CreditErrors = FieldErrors<keyof z.infer<typeof creditSchema>>;

/** Algo para anotar en la cuenta de un cliente. */
export function parseCredit(formData: FormData) {
  return validate(creditSchema, {
    customerId: readText(formData, "customerId"),
    amount: readText(formData, "amount"),
    description: readText(formData, "description") || undefined,
  });
}

const paymentSchema = z.object({
  amount: positiveMoneyField,
  method: z.enum(MONEY_METHODS, "Elegí cómo te pagaron."),
});

export type PaymentErrors = FieldErrors<keyof z.infer<typeof paymentSchema>>;

export function parsePayment(formData: FormData) {
  return validate(paymentSchema, {
    amount: readText(formData, "amount"),
    method: readText(formData, "method"),
  });
}
